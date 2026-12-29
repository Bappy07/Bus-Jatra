import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Booking from "@/models/Booking";
import Payment from "@/models/Payment";
import Refund from "@/models/Refund";
import AuditLog from "@/models/AuditLog";
import "@/models/Route";
import "@/models/Stoppage";
import "@/models/Bus";
import { requireRole } from "@/lib/authz";

export async function GET(request: NextRequest) {
  const { response } = await requireRole(request, ["admin"]);
  if (response) return response;
  await connectDB();
  const params = request.nextUrl.searchParams;
  const filter: Record<string, unknown> = {};
  const status = params.get("status");
  const method = params.get("paymentMethod");
  const query = params.get("query")?.trim().toLowerCase();
  if (status && status !== "all") filter.status = status;
  if (method && method !== "all") filter.paymentMethod = method;
  if (query) {
    filter.$or = [
      { reference: query.toUpperCase() },
      { ticketNumber: query.toUpperCase() },
      { "passenger.phone": query },
      { "passenger.name": new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") },
    ];
  }
  const [bookings, refunds, payments] = await Promise.all([
    Booking.find(filter).populate({
      path: "tripId",
      populate: [
        { path: "routeId", populate: [{ path: "startPoint", select: "name" }, { path: "endPoint", select: "name" }] },
        { path: "busId", select: "name registrationNumber" },
      ],
    }).sort({ createdAt: -1 }).limit(200).lean(),
    Refund.find().sort({ createdAt: -1 }).limit(100).lean(),
    Payment.find().sort({ createdAt: -1 }).limit(100).lean(),
  ]);
  return NextResponse.json({ success: true, data: { bookings, refunds, payments } });
}

export async function PATCH(request: NextRequest) {
  const { session, response } = await requireRole(request, ["admin"]);
  if (response || !session?.user?.email) return response!;
  const body = await request.json().catch(() => null);
  const refundId = String(body?.refundId ?? "");
  const refundStatus = body?.status;
  if (!refundId || !["pending", "processed", "rejected"].includes(refundStatus)) {
    return NextResponse.json({ success: false, message: "refundId and valid status required" }, { status: 400 });
  }
  await connectDB();
  const refund = await Refund.findByIdAndUpdate(
    refundId,
    { $set: { status: refundStatus, processedBy: session.user.email.toLowerCase(), processedAt: new Date() } },
    { new: true }
  );
  if (!refund) return NextResponse.json({ success: false, message: "Refund not found" }, { status: 404 });
  if (refundStatus === "processed") {
    await Booking.findByIdAndUpdate(refund.bookingId, { $set: { paymentStatus: "refunded" } });
  }
  await AuditLog.create({
    actorEmail: session.user.email.toLowerCase(),
    actorRole: "admin",
    action: "UPDATE_REFUND",
    entityType: "Refund",
    entityId: refundId,
    meta: { status: refundStatus, amount: refund.amount, reference: refund.reference },
  });
  return NextResponse.json({ success: true, data: refund });
}
