import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Booking from "@/models/Booking";
import Trip from "@/models/Trip";
import TripSeat from "@/models/TripSeat";
import Refund from "@/models/Refund";
import Payment from "@/models/Payment";
import "@/models/Route";
import "@/models/Stoppage";
import "@/models/Bus";
import { requireRole } from "@/lib/authz";
import { createBooking } from "@/lib/bookings";
import { getSettings } from "@/lib/settings";

export async function GET(request: NextRequest) {
  const { session, role, response } = await requireRole(request, ["admin", "counter", "passenger"]);
  if (response || !session?.user?.email) return response!;
  await connectDB();
  const filter: Record<string, unknown> = {};
  const params = request.nextUrl.searchParams;
  const ref = params.get("reference")?.trim().toUpperCase();
  const query = params.get("query")?.trim().toLowerCase();

  if (role === "passenger") filter.userId = session.user.id;
  else if (role === "counter") filter.soldBy = session.user.email.toLowerCase();
  if (ref) filter.reference = ref;
  if (query) {
    filter.$or = [
      { reference: query.toUpperCase() },
      { ticketNumber: query.toUpperCase() },
      { "passenger.phone": query },
      { "passenger.name": new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") },
    ];
  }
  const items = await Booking.find(filter)
    .populate({
      path: "tripId",
      populate: [
        { path: "routeId", populate: [{ path: "startPoint", select: "name nameBn" }, { path: "endPoint", select: "name nameBn" }] },
        { path: "busId", select: "name registrationNumber" },
      ],
    })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  return NextResponse.json({ success: true, data: items });
}

export async function POST(request: NextRequest) {
  return createBooking(request);
}

export async function PATCH(request: NextRequest) {
  const { session, role, response } = await requireRole(request, ["admin", "counter", "passenger"]);
  if (response || !session?.user?.email) return response!;
  const body = await request.json().catch(() => null);
  const reference = String(body?.reference ?? "").trim().toUpperCase();
  if (!reference) return NextResponse.json({ success: false, message: "Booking reference required" }, { status: 400 });
  await connectDB();
  const booking = await Booking.findOne({ reference });
  if (!booking) return NextResponse.json({ success: false, message: "Booking not found" }, { status: 404 });
  if (role === "passenger" && booking.userId !== session.user.id) {
    return NextResponse.json({ success: false, message: "Access denied" }, { status: 403 });
  }
  if (role === "counter" && booking.soldBy !== session.user.email.toLowerCase()) {
    return NextResponse.json({ success: false, message: "You can only cancel tickets sold at your counter" }, { status: 403 });
  }
  if (booking.status === "cancelled") return NextResponse.json({ success: true, message: "Already cancelled", data: booking });

  const trip = await Trip.findById(booking.tripId);
  if (!trip) return NextResponse.json({ success: false, message: "Trip missing" }, { status: 404 });
  const settings = await getSettings();
  const hoursToDeparture = (trip.departureAt.getTime() - Date.now()) / 3600000;
  if (hoursToDeparture < settings.cancellationHours && role === "passenger") {
    return NextResponse.json({ success: false, message: `Cancellation closes ${settings.cancellationHours} hours before departure` }, { status: 409 });
  }
  const refundRatio = hoursToDeparture >= settings.fullRefundHours ? 1 : hoursToDeparture >= settings.cancellationHours ? 0.5 : 0;
  const refundAmount = Math.round(booking.amount * refundRatio);
  const wasPaid = booking.paymentStatus === "paid";

  // Atomic transition prevents double cancellation / duplicate refunds under concurrency.
  const cancelled = await Booking.findOneAndUpdate(
    { _id: booking._id, status: { $ne: "cancelled" } },
    { $set: { status: "cancelled", cancelledAt: new Date(), refundAmount, ...(wasPaid ? { paymentStatus: "refunded" } : {}) } },
    { new: true }
  );
  if (!cancelled) return NextResponse.json({ success: true, message: "Already cancelled", data: booking });

  await TripSeat.updateMany(
    { tripId: booking.tripId, seatLabel: { $in: booking.seats }, bookingId: booking._id },
    { $set: { status: "available" }, $unset: { bookingId: "", holdToken: "", holdExpiresAt: "" } }
  );
  if (refundAmount > 0 && wasPaid) {
    await Payment.updateMany({ bookingId: booking._id, status: "initiated" }, { $set: { status: "cancelled" } });
    await Refund.findOneAndUpdate(
      { bookingId: booking._id },
      {
        $setOnInsert: { bookingId: booking._id, reference: booking.reference, amount: refundAmount, reason: "Passenger/counter cancellation" },
        $set: {
          status: booking.paymentMethod === "cash" ? "processed" : "pending",
          requestedBy: session.user.email.toLowerCase(),
          processedBy: booking.paymentMethod === "cash" ? session.user.email.toLowerCase() : undefined,
          processedAt: booking.paymentMethod === "cash" ? new Date() : undefined,
        },
      },
      { upsert: true }
    );
  }
  return NextResponse.json({ success: true, message: "Booking cancelled", refundAmount, data: cancelled });
}
