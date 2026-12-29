import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import TripSeat from "@/models/TripSeat";
import Trip from "@/models/Trip";
import mongoose from "mongoose";
import { releaseExpiredSeatHolds } from "@/lib/seats";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) return NextResponse.json({ success: false, message: "Invalid trip ID" }, { status: 400 });
  await connectDB();
  const trip = await Trip.findById(id).lean();
  if (!trip) return NextResponse.json({ success: false, message: "Trip not found" }, { status: 404 });
  await releaseExpiredSeatHolds();
  const seats = await TripSeat.find({ tripId: trip._id }).select("seatLabel status").sort("seatLabel").lean();
  return NextResponse.json({ success: true, tripId: id, data: seats });
}
