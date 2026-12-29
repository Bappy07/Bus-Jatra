import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/mongodb";
import Trip from "@/models/Trip";
import Route from "@/models/Route";
import TripSeat from "@/models/TripSeat";
import "@/models/Bus";
import "@/models/Operator";
import "@/models/Stoppage";
import { releaseExpiredSeatHolds } from "@/lib/seats";

export async function GET(request: NextRequest) {
  await connectDB();
  await releaseExpiredSeatHolds();
  const { searchParams } = request.nextUrl;
  const routeId = searchParams.get("routeId");
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const date = searchParams.get("date"); // YYYY-MM-DD (Bangladesh local time)

  const routeQuery: Record<string, unknown> = { isActive: true, verificationStatus: "verified" };
  if (routeId) {
    if (!mongoose.Types.ObjectId.isValid(routeId)) {
      return NextResponse.json({ success: false, message: "Invalid route ID" }, { status: 400 });
    }
    routeQuery._id = routeId;
  }
  if (from) {
    if (!mongoose.Types.ObjectId.isValid(from)) {
      return NextResponse.json({ success: false, message: "Invalid origin stoppage" }, { status: 400 });
    }
    routeQuery.startPoint = from;
  }
  if (to) {
    if (!mongoose.Types.ObjectId.isValid(to)) {
      return NextResponse.json({ success: false, message: "Invalid destination stoppage" }, { status: 400 });
    }
    routeQuery.endPoint = to;
  }
  const verifiedRoutes = await Route.find(routeQuery).select("_id").lean();
  if (verifiedRoutes.length === 0) return NextResponse.json({ success: true, data: [] });

  const query: Record<string, unknown> = {
    isActive: true,
    status: { $in: ["scheduled", "boarding"] },
    routeId: { $in: verifiedRoutes.map((r) => r._id) },
  };
  if (date) {
    const start = new Date(`${date}T00:00:00+06:00`);
    const end = new Date(`${date}T23:59:59.999+06:00`);
    if (!isNaN(start.getTime()) && !isNaN(end.getTime())) query.departureAt = { $gte: start, $lte: end };
  } else {
    query.departureAt = { $gte: new Date(Date.now() - 2 * 60 * 60 * 1000) };
  }

  const trips = await Trip.find(query)
    .populate({
      path: "routeId",
      select: "name routeCode startPoint endPoint totalDistanceKm",
      populate: [{ path: "startPoint", select: "name nameBn" }, { path: "endPoint", select: "name nameBn" }],
    })
    .populate("busId", "name registrationNumber capacity")
    .populate("operatorId", "name code")
    .sort({ departureAt: 1 })
    .limit(100)
    .lean();

  const ids = trips.map((t) => t._id);
  const seats = await TripSeat.aggregate([
    { $match: { tripId: { $in: ids } } },
    { $group: { _id: { tripId: "$tripId", status: "$status" }, count: { $sum: 1 } } },
  ]);
  const seatMap = new Map<string, { available: number; held: number; sold: number }>();
  for (const s of seats) {
    const key = String(s._id.tripId);
    const entry = seatMap.get(key) || { available: 0, held: 0, sold: 0 };
    entry[s._id.status as "available" | "held" | "sold"] = s.count;
    seatMap.set(key, entry);
  }
  const data = trips.map((t) => ({ ...t, seats: seatMap.get(String(t._id)) || { available: 0, held: 0, sold: 0 } }));
  return NextResponse.json({ success: true, data });
}
