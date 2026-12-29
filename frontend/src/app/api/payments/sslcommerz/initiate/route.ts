import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Booking from "@/models/Booking";
import { requireRole } from "@/lib/authz";
import { initiateSslSession } from "@/lib/sslcommerz";

export async function POST(request: NextRequest) {
  const { session, role, response } = await requireRole(request, ["admin","counter","passenger"]);
  if (response || !session?.user?.email) return response!;
  const reference = String((await request.json().catch(() => ({}))).reference ?? "").trim().toUpperCase();
  if (!reference) return NextResponse.json({ success: false, message: "Booking reference required" }, { status: 400 });
  await connectDB();
  const booking = await Booking.findOne({ reference });
  if (!booking) return NextResponse.json({ success: false, message: "Booking not found" }, { status: 404 });
  if (role === "passenger" && booking.userId !== session.user.id) return NextResponse.json({ success: false, message: "Access denied" }, { status: 403 });
  if (booking.status !== "pending" || booking.paymentStatus !== "pending" || booking.paymentMethod !== "online") return NextResponse.json({ success: false, message: "Booking is not awaiting online payment" }, { status: 409 });
  try {
    const sessionData = await initiateSslSession(booking);
    return NextResponse.json({ success: true, ...sessionData });
  } catch (error) {
    return NextResponse.json({ success: false, message: error instanceof Error ? error.message : "Payment initiation failed" }, { status: 502 });
  }
}
