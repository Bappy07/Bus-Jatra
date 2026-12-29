import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import connectDB from "@/lib/mongodb";
import Trip from "@/models/Trip";
import Route from "@/models/Route";
import Booking from "@/models/Booking";
import TripSeat from "@/models/TripSeat";
import Refund from "@/models/Refund";
import Payment from "@/models/Payment";
import { requireRole } from "@/lib/authz";
import { audit } from "@/lib/audit";
import { releaseBookingHolds } from "@/lib/seats";

const schema = z.object({
  fare: z.number().nonnegative().optional(),
  status: z.enum(["scheduled", "boarding", "departed", "completed", "cancelled"]).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { session, response } = await requireRole(request, ["admin"]);
  if (response || !session?.user?.email) return response!;
  const { id } = await context.params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ success: false, message: "Invalid data" }, { status: 400 });
  await connectDB();
  const existing = await Trip.findById(id);
  if (!existing) return NextResponse.json({ success: false, message: "Trip not found" }, { status: 404 });

  if ((parsed.data.isActive === true || parsed.data.status === "scheduled") && (!existing.isActive || existing.status === "cancelled")) {
    const route = await Route.findById(existing.routeId).lean();
    if (!route || route.verificationStatus !== "verified" || !route.isActive) {
      return NextResponse.json({ success: false, message: "Route must be verified and active before reactivating a trip" }, { status: 409 });
    }
  }

  const doc = await Trip.findByIdAndUpdate(id, { $set: parsed.data }, { new: true });

  if (parsed.data.status === "cancelled" && existing.status !== "cancelled") {
    const bookings = await Booking.find({ tripId: doc!._id, status: { $in: ["pending", "confirmed"] } }).lean();
    for (const b of bookings) {
      await TripSeat.updateMany(
        { tripId: doc!._id, bookingId: b._id },
        { $set: { status: "available" }, $unset: { holdToken: "", holdExpiresAt: "", bookingId: "" } }
      );
      await Booking.updateOne(
        { _id: b._id },
        { $set: { status: "cancelled", cancelledAt: new Date(), paymentStatus: b.paymentStatus === "paid" ? "refunded" : "failed" } }
      );
      if (b.paymentStatus === "paid") {
        await Refund.findOneAndUpdate(
          { bookingId: b._id },
          {
            $setOnInsert: {
              bookingId: b._id,
              reference: b.reference,
              amount: b.amount,
              reason: "Trip cancelled by administrator",
              requestedBy: session.user.email.toLowerCase(),
              status: "pending",
            },
          },
          { upsert: true }
        );
      }
    }
    await Payment.updateMany({ bookingId: { $in: bookings.map((b) => b._id) }, status: "initiated" }, { $set: { status: "cancelled" } });
  } else if (parsed.data.isActive === false) {
    const pending = await Booking.find({ tripId: doc!._id, status: "pending" }).lean();
    for (const b of pending) await releaseBookingHolds(b._id);
    await Booking.updateMany({ tripId: doc!._id, status: "pending" }, { $set: { status: "expired", paymentStatus: "failed" } });
    await Payment.updateMany({ bookingId: { $in: pending.map((b) => b._id) }, status: "initiated" }, { $set: { status: "cancelled" } });
  }

  await audit(session.user.email, "UPDATE_TRIP", "Trip", id, parsed.data);
  return NextResponse.json({ success: true, data: doc });
}
