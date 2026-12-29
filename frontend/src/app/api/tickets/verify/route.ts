import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Booking from "@/models/Booking";
import "@/models/Route";
import "@/models/Stoppage";
import "@/models/Bus";

export async function GET(request: NextRequest) {
  const ticket = request.nextUrl.searchParams.get("ticket")?.trim().toUpperCase();
  const code = request.nextUrl.searchParams.get("code")?.trim().toUpperCase();
  if (!ticket || !code) return NextResponse.json({ success: false, message: "Ticket number and verification code required" }, { status: 400 });
  await connectDB();
  const booking = await Booking.findOne({ ticketNumber: ticket }).select("+verificationCode").populate({ path: "tripId", populate: [{ path: "routeId", populate: [{ path: "startPoint", select: "name nameBn" }, { path: "endPoint", select: "name nameBn" }] }, { path: "busId", select: "name registrationNumber" }] }).lean();
  if (!booking || booking.verificationCode !== code) return NextResponse.json({ success: false, valid: false, message: "Invalid ticket or code" }, { status: 404 });
  const safe = { ...booking } as Record<string, unknown>;
  delete safe.verificationCode;
  return NextResponse.json({ success: true, valid: booking.status === "confirmed", status: booking.status, paymentStatus: booking.paymentStatus, data: safe });
}
