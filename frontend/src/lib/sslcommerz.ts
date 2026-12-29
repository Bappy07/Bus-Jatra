import crypto from "crypto";
import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Booking from "@/models/Booking";
import Payment from "@/models/Payment";
import Refund from "@/models/Refund";
import TripSeat from "@/models/TripSeat";
import { releaseBookingHolds } from "@/lib/seats";

export function sslConfig() {
  const storeId = process.env.SSLCOMMERZ_STORE_ID;
  const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;
  if (!storeId || !storePassword) return null;
  const isSandbox = process.env.SSLCOMMERZ_IS_SANDBOX !== "false";
  return {
    storeId,
    storePassword,
    baseUrl: isSandbox ? "https://sandbox.sslcommerz.com" : "https://securepay.sslcommerz.com",
    origin: process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL || "",
  };
}

export async function initiateSslSession(booking: ReturnType<typeof Booking.prototype.toObject>) {
  const cfg = sslConfig();
  if (!cfg) throw new Error("SSLCommerz credentials are missing");
  const tranId = `BJ-${booking.reference}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const payload = new URLSearchParams({
    store_id: cfg.storeId,
    store_passwd: cfg.storePassword,
    total_amount: String(booking.amount),
    currency: "BDT",
    tran_id: tranId,
    success_url: `${cfg.origin}/api/payments/sslcommerz/success`,
    fail_url: `${cfg.origin}/api/payments/sslcommerz/fail`,
    cancel_url: `${cfg.origin}/api/payments/sslcommerz/cancel`,
    ipn_url: `${cfg.origin}/api/payments/sslcommerz/ipn`,
    emi_channel: "0",
    shipping_method: "NO",
    product_name: "BUS JATRA Ticket",
    product_category: "Transportation",
    product_profile: "general",
    cus_name: booking.passenger.name,
    cus_email: booking.passenger.email || "passenger@busjatra.local",
    cus_add1: booking.passenger.name,
    cus_city: "Dhaka",
    cus_country: "Bangladesh",
    cus_phone: booking.passenger.phone,
  });
  const res = await fetch(`${cfg.baseUrl}/gwprocess/v4/api.php`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: payload.toString(),
  });
  const json = await res.json() as { status?: string; sessionkey?: string; GatewayPageURL?: string; failedreason?: string };
  if (json.status !== "SUCCESS" || !json.GatewayPageURL) {
    throw new Error(json.failedreason || "SSLCommerz session creation failed");
  }
  await connectDB();
  // Keep every gateway attempt as its own transaction record for auditability.
  await Payment.updateMany(
    { bookingId: booking._id, status: "initiated", transactionId: { $ne: tranId } },
    { $set: { status: "cancelled" } }
  );
  await Payment.create({
    bookingId: booking._id,
    transactionId: tranId,
    gateway: "sslcommerz",
    amount: booking.amount,
    status: "initiated",
    rawResponse: { sessionkey: json.sessionkey },
  });
  return { transactionId: tranId, GatewayPageURL: json.GatewayPageURL, sessionkey: json.sessionkey };
}

export async function validateSslTransaction(tranId: string, valId: string, amount?: string) {
  const cfg = sslConfig();
  if (!cfg) return { valid: false, reason: "Credentials missing" };
  const params = new URLSearchParams({ store_id: cfg.storeId, store_passwd: cfg.storePassword, tran_id: tranId, val_id: valId });
  const res = await fetch(`${cfg.baseUrl}/validator/api/validationserverAPI.php?${params.toString()}`);
  const json = await res.json() as { status?: string; tran_id?: string; amount?: string; card_type?: string; bank_tran_id?: string; error?: string };
  if (json.status !== "VALID" || json.tran_id !== tranId) {
    return { valid: false, reason: json.error || "Validation failed" };
  }
  if (amount && Number(amount) > 0 && Math.abs(Number(json.amount) - Number(amount)) > 0.01) {
    return { valid: false, reason: "Amount mismatch" };
  }
  return { valid: true, data: json };
}

export async function finalizePayment(tranId: string, valId: string, status: string, amount?: string) {
  // Never trust browser/IPN POST fields alone: verify against SSLCommerz validator.
  const validated = await validateSslTransaction(tranId, valId, amount);
  if (!validated.valid) return { success: false as const, message: validated.reason };
  await connectDB();
  const payment = await Payment.findOne({ transactionId: tranId });
  if (!payment) return { success: false as const, message: "Transaction not found" };
  if (payment.status === "validated") return { success: true as const, alreadyProcessed: true };
  if (payment.status === "cancelled" || payment.status === "failed") return { success: false as const, message: "Transaction is no longer active" };
  if (status !== "VALID" && status !== "SUCCESS") return { success: false as const, message: "Payment not successful" };
  if (Math.abs(Number(validated.data?.amount) - payment.amount) > 0.01) {
    return { success: false as const, message: "Amount mismatch with booking" };
  }

  // Atomic status transition guarantees only one callback finalizes the booking.
  const claimed = await Payment.updateOne({ _id: payment._id, status: "initiated" }, { $set: { status: "validated" } });
  if (claimed.modifiedCount === 1) {
    const booking = await Booking.findById(payment.bookingId);
    const promoted = booking
      ? await TripSeat.updateMany(
          { bookingId: booking._id, status: "held" },
          { $set: { status: "sold" }, $unset: { holdToken: "", holdExpiresAt: "" } }
        )
      : null;

    if (booking && promoted && promoted.modifiedCount === booking.seats.length) {
      await Booking.updateOne(
        { _id: booking._id, status: "pending" },
        { $set: { status: "confirmed", paymentStatus: "paid" } }
      );
    } else if (booking) {
      // Seat hold expired before payment confirmation. Never double-book: cancel
      // the ticket and record a pending refund for manual administrator processing.
      await Booking.updateOne(
        { _id: booking._id, status: "pending" },
        { $set: { status: "cancelled", paymentStatus: "pending" } }
      );
      await Refund.findOneAndUpdate(
        { bookingId: booking._id },
        {
          $setOnInsert: {
            bookingId: booking._id,
            reference: booking.reference,
            amount: booking.amount,
            reason: "Seat hold expired after successful gateway payment — manual refund required",
            requestedBy: "system",
            status: "pending",
          },
        },
        { upsert: true }
      );
    }
  }
  const booking = await Booking.findById(payment.bookingId).lean();
  return { success: true as const, alreadyProcessed: false, redirect: `/tickets/${booking?.reference ?? ""}` };
}

export async function finalizeFailed(tranId: string, mode: "fail" | "cancel") {
  await connectDB();
  const payment = await Payment.findOne({ transactionId: tranId });
  if (!payment) return NextResponse.json({ success: false, message: "Transaction not found" }, { status: 404 });
  if (payment.status !== "validated") {
    const updated = await Payment.updateOne(
      { _id: payment._id, status: { $ne: "validated" } },
      { $set: { status: mode === "cancel" ? "cancelled" : "failed" } }
    );
    if (updated.modifiedCount === 1) {
      await releaseBookingHolds(payment.bookingId);
      await Booking.updateOne(
        { _id: payment.bookingId, status: "pending" },
        { $set: { status: "expired", paymentStatus: "failed" } }
      );
    }
  }
  return NextResponse.json({ success: true, message: `Payment ${mode}d` });
}
