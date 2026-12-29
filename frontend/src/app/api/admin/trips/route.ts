import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import connectDB from "@/lib/mongodb";
import Trip from "@/models/Trip";
import Bus from "@/models/Bus";
import Route from "@/models/Route";
import TripSeat from "@/models/TripSeat";
import { requireRole } from "@/lib/authz";
import { audit } from "@/lib/audit";

const schema = z.object({
  routeId: z.string().min(1),
  busId: z.string().min(1),
  departureAt: z.string().min(1),
  arrivalAt: z.string().min(1),
  fare: z.number().nonnegative(),
  status: z.enum(["scheduled","boarding","departed","completed","cancelled"]).optional(),
  isActive: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  const { response } = await requireRole(request, ["admin"]);
  if (response) return response;
  await connectDB();
  const items = await Trip.find().populate("routeId","name routeCode startPoint endPoint").populate("busId","name registrationNumber capacity").populate("operatorId","name code").sort({ departureAt: -1 }).limit(200).lean();
  return NextResponse.json({ success: true, data: items });
}

export async function POST(request: NextRequest) {
  const { session, response } = await requireRole(request, ["admin"]);
  if (response || !session?.user?.email) return response!;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ success:false, message:"Invalid trip data", errors: parsed.error.flatten() }, { status:400 });
  const dep = new Date(parsed.data.departureAt);
  const arr = new Date(parsed.data.arrivalAt);
  if (isNaN(dep.getTime()) || isNaN(arr.getTime()) || arr <= dep) return NextResponse.json({ success:false, message:"Invalid departure/arrival time" }, { status:400 });
  await connectDB();
  const [route,bus] = await Promise.all([Route.findById(parsed.data.routeId).lean(), Bus.findById(parsed.data.busId).lean()]);
  if (!route || !bus) return NextResponse.json({ success:false, message:"Route or bus not found" }, { status:400 });
  if (route.verificationStatus !== "verified") return NextResponse.json({ success:false, message:"Route must be verified before scheduling trips" }, { status:400 });
  if (!bus.isActive) return NextResponse.json({ success:false, message:"Bus is inactive" }, { status:400 });
  const overlap = await Trip.findOne({ busId: bus._id, isActive:true, status: { $nin: ["cancelled","completed"] }, departureAt: { $lt: arr }, arrivalAt: { $gt: dep } }).lean();
  if (overlap) return NextResponse.json({ success:false, message:"Bus is already assigned to an overlapping trip" }, { status:409 });
  const trip = await Trip.create({ routeId: route._id, busId: bus._id, operatorId: bus.operatorId, departureAt: dep, arrivalAt: arr, fare: parsed.data.fare, status: parsed.data.status ?? "scheduled", isActive: parsed.data.isActive ?? true });
  const seats = (bus.seatLayout as {label:string}[]).map((s) => ({ tripId: trip._id, seatLabel: s.label, status: "available" as const }));
  await TripSeat.insertMany(seats, { ordered: false });
  await audit(session.user.email, "CREATE_TRIP", "Trip", String(trip._id), { routeId: String(route._id), busId: String(bus._id), fare: trip.fare, departureAt: dep.toISOString() });
  return NextResponse.json({ success:true, data: trip }, { status:201 });
}
