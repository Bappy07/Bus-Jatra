import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import crypto from "crypto";
import connectDB from "@/lib/mongodb";
import Trip from "@/models/Trip";
import TripSeat from "@/models/TripSeat";
import Booking from "@/models/Booking";
import Payment from "@/models/Payment";
import UserRole from "@/models/UserRole";
import { requireRole, type AppRole } from "@/lib/authz";
import { makeBookingReference, makeTicketNumber, makeVerificationCode } from "@/lib/ids";
import { getSettings } from "@/lib/settings";
import { releaseExpiredSeatHolds } from "@/lib/seats";

export async function createBooking(request: NextRequest, forcedRole?: AppRole) {
  const { session, role, response } = await requireRole(request, ["admin", "counter", "passenger"]);
  if (response || !session?.user?.email) return response!;
  const effective = forcedRole ?? role!;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ success: false, message: "Invalid booking request" }, { status: 400 });
  }
  const tripId = String(body.tripId ?? "");
  const seats: string[] = Array.isArray(body.seats)
    ? [...new Set<string>(body.seats.map((s: unknown) => String(s).trim()).filter(Boolean))]
    : [];
  const passenger = (body.passenger && typeof body.passenger === "object" ? body.passenger : {}) as Record<string, unknown>;
  const paymentMethod = body.paymentMethod === "cash" ? "cash" : "online";

  if (!mongoose.Types.ObjectId.isValid(tripId) || seats.length === 0 || seats.length > 8 ||
      !String(passenger.name ?? "").trim() || !String(passenger.phone ?? "").trim()) {
    return NextResponse.json({ success: false, message: "Trip, 1-8 seats, passenger name and phone are required" }, { status: 400 });
  }
  if (paymentMethod === "cash" && effective !== "counter" && effective !== "admin") {
    return NextResponse.json({ success: false, message: "Cash sales are available only at ticket counters" }, { status: 403 });
  }
  if (paymentMethod === "online" && !(process.env.SSLCOMMERZ_STORE_ID && process.env.SSLCOMMERZ_STORE_PASSWORD)) {
    return NextResponse.json({ success: false, message: "Online payment is not configured yet" }, { status: 503 });
  }

  await connectDB();
  const settings = await getSettings();
  if (settings.maintenanceMode && effective !== "admin") {
    return NextResponse.json({ success: false, message: "Booking is temporarily paused for maintenance" }, { status: 503 });
  }

  const trip = await Trip.findById(tripId);
  if (!trip || !trip.isActive || trip.status !== "scheduled") {
    return NextResponse.json({ success: false, message: "Trip is not available for booking" }, { status: 409 });
  }
  if (trip.departureAt.getTime() <= Date.now() + settings.bookingWindowMinutes * 60 * 1000) {
    return NextResponse.json({ success: false, message: `Booking window closes ${settings.bookingWindowMinutes} minutes before departure` }, { status: 409 });
  }

  // Expire stale holds and abandoned pending online bookings before claiming seats.
  await releaseExpiredSeatHolds();
  const isCash = paymentMethod === "cash";
  const holdToken = crypto.randomBytes(12).toString("hex");
  // Online checkouts get a longer hold because the passenger must complete the gateway form.
  const holdMinutes = isCash ? settings.holdMinutes : Math.max(settings.holdMinutes, 45);
  const holdExpiresAt = new Date(Date.now() + holdMinutes * 60 * 1000);
  // Atomic conditional claim: only seats currently "available" can be taken.
  const claimed = await TripSeat.updateMany(
    { tripId: trip._id, seatLabel: { $in: seats }, status: "available" },
    { $set: { status: "held", holdToken, holdExpiresAt } }
  );
  if (claimed.modifiedCount !== seats.length) {
    return NextResponse.json({ success: false, message: "One or more seats are no longer available. Please refresh seat selection." }, { status: 409 });
  }

  const staff = isCash
    ? await UserRole.findOne({ email: session.user.email.toLowerCase(), isActive: true }).lean()
    : null;

  try {
    const amount = trip.fare * seats.length;
    const booking = await Booking.create({
      reference: makeBookingReference(),
      userId: session.user.id,
      tripId: trip._id,
      seats,
      passenger: {
        name: String(passenger.name).trim().slice(0, 120),
        phone: String(passenger.phone).trim().slice(0, 30),
        email: passenger.email ? String(passenger.email).trim().toLowerCase() : undefined,
        nationalId: passenger.nationalId ? String(passenger.nationalId).trim().slice(0, 40) : undefined,
      },
      amount,
      paymentMethod,
      paymentStatus: isCash ? "paid" : "pending",
      status: isCash ? "confirmed" : "pending",
      ticketNumber: makeTicketNumber(),
      verificationCode: makeVerificationCode(),
      counterId: isCash ? staff?.counterId ?? "MAIN" : undefined,
      soldBy: isCash ? session.user.email.toLowerCase() : undefined,
    });

    // Confirm seats only for the exact hold token we created.
    // Cash sales mark seats sold immediately; online bookings keep them held with
    // an expiry until the gateway validates payment, preventing abandoned checkouts
    // from blocking inventory forever.
    const finalized = await TripSeat.updateMany(
      { tripId: trip._id, seatLabel: { $in: seats }, holdToken },
      isCash
        ? { $set: { status: "sold", bookingId: booking._id }, $unset: { holdToken: "", holdExpiresAt: "" } }
        : { $set: { bookingId: booking._id } }
    );
    if (finalized.modifiedCount !== seats.length) {
      throw new Error("Seat hold was lost before confirmation");
    }

    if (isCash) {
      await Payment.create({ bookingId: booking._id, transactionId: `CASH-${booking.reference}`, gateway: "cash", amount, status: "validated" });
      return NextResponse.json({ success: true, message: "Ticket sold successfully", data: booking });
    }
    return NextResponse.json({ success: true, message: "Booking created. Proceed to online payment.", data: booking });
  } catch (error) {
    await TripSeat.updateMany(
      { tripId: trip._id, holdToken },
      { $set: { status: "available" }, $unset: { holdToken: "", holdExpiresAt: "", bookingId: "" } }
    );
    console.error("Create booking error:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ success: false, message: "Unable to complete booking" }, { status: 500 });
  }
}
