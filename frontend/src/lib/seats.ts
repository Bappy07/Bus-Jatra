import mongoose from "mongoose";
import connectDB from "@/lib/mongodb";
import TripSeat from "@/models/TripSeat";
import Booking from "@/models/Booking";
import Payment from "@/models/Payment";

/**
 * Releases expired seat holds and expires abandoned pending online bookings
 * whose hold window elapsed before the gateway confirmed payment.
 */
export async function releaseExpiredSeatHolds() {
  await connectDB();
  const now = new Date();
  const stale = await TripSeat.find({
    status: "held",
    holdExpiresAt: { $lt: now },
    bookingId: { $exists: true, $ne: null },
  })
    .select("bookingId")
    .lean();

  await TripSeat.updateMany(
    { status: "held", holdExpiresAt: { $lt: now } },
    {
      $set: { status: "available" },
      $unset: { holdToken: "", holdExpiresAt: "", bookingId: "" },
    }
  );

  const bookingIds = [...new Set(stale.map((s) => String(s.bookingId)))].filter(Boolean);
  if (bookingIds.length > 0) {
    await Booking.updateMany(
      { _id: { $in: bookingIds }, status: "pending", paymentMethod: "online" },
      { $set: { status: "expired", paymentStatus: "failed" } }
    );
    await Payment.updateMany(
      { bookingId: { $in: bookingIds }, status: "initiated" },
      { $set: { status: "cancelled" } }
    );
  }
}

/** Releases held seats belonging to a specific booking (payment fail/cancel). */
export async function releaseBookingHolds(bookingId: mongoose.Types.ObjectId | string) {
  await TripSeat.updateMany(
    { bookingId, status: "held" },
    {
      $set: { status: "available" },
      $unset: { holdToken: "", holdExpiresAt: "", bookingId: "" },
    }
  );
}
