import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Booking from "@/models/Booking";
import Payment from "@/models/Payment";
import Refund from "@/models/Refund";
import AuditLog from "@/models/AuditLog";
import UserRole from "@/models/UserRole";
import { requireRole } from "@/lib/authz";

function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export async function GET(request: NextRequest) {
  const { response } = await requireRole(request, ["admin"]);
  if (response) return response;
  await connectDB();
  const format = request.nextUrl.searchParams.get("format");
  const [bookings, payments, refunds, audit] = await Promise.all([
    Booking.find().sort({ createdAt: -1 }).limit(1000).lean(),
    Payment.find().sort({ createdAt: -1 }).limit(1000).lean(),
    Refund.find().sort({ createdAt: -1 }).limit(500).lean(),
    AuditLog.find().sort({ createdAt: -1 }).limit(200).lean(),
  ]);

  if (format === "csv") {
    const header = ["Reference", "Ticket", "Date", "Status", "Payment", "Method", "Seats", "Passenger", "Phone", "Amount", "Counter", "Sold By"];
    const rows = bookings.map((b) => [
      b.reference, b.ticketNumber, new Date(b.createdAt).toISOString(), b.status, b.paymentStatus,
      b.paymentMethod, b.seats.join(" "), b.passenger.name, b.passenger.phone, b.amount,
      b.counterId ?? "", b.soldBy ?? "",
    ].map(csvCell).join(","));
    const csv = [header.map(csvCell).join(","), ...rows].join("\r\n");
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="bus-jatra-report-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  }

  const confirmed = bookings.filter((b) => b.status === "confirmed");
  const cancelled = bookings.filter((b) => b.status === "cancelled");
  const dailyMap = new Map<string, { date: string; bookings: number; revenue: number; cancelled: number }>();
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    dailyMap.set(key, { date: key, bookings: 0, revenue: 0, cancelled: 0 });
  }
  for (const b of bookings) {
    const key = new Date(b.createdAt).toISOString().slice(0, 10);
    const entry = dailyMap.get(key);
    if (!entry) continue;
    entry.bookings += 1;
    if (b.status === "confirmed") entry.revenue += b.amount;
    if (b.status === "cancelled") entry.cancelled += 1;
  }

  const counterMap = new Map<string, { counterId: string; soldBy: string; tickets: number; revenue: number }>();
  for (const b of confirmed.filter((x) => x.paymentMethod === "cash")) {
    const key = `${b.counterId ?? "MAIN"}|${b.soldBy ?? "unknown"}`;
    const entry = counterMap.get(key) ?? { counterId: b.counterId ?? "MAIN", soldBy: b.soldBy ?? "unknown", tickets: 0, revenue: 0 };
    entry.tickets += 1;
    entry.revenue += b.amount;
    counterMap.set(key, entry);
  }

  // Passenger accounts from Better Auth's user collection.
  const mongo = (await import("mongoose")).default.connection.db;
  const passengers = mongo
    ? await mongo.collection("user").find({}, { projection: { name: 1, email: 1, createdAt: 1, phone: 1 } }).sort({ createdAt: -1 }).limit(200).toArray()
    : [];
  const staff = await UserRole.find({ role: "counter" }).lean();

  return NextResponse.json({
    success: true,
    data: {
      summary: {
        totalRevenue: confirmed.reduce((s, b) => s + b.amount, 0),
        onlineRevenue: confirmed.filter((b) => b.paymentMethod === "online").reduce((s, b) => s + b.amount, 0),
        cashRevenue: confirmed.filter((b) => b.paymentMethod === "cash").reduce((s, b) => s + b.amount, 0),
        totalBookings: bookings.length,
        confirmedBookings: confirmed.length,
        cancelledBookings: cancelled.length,
        refundsPending: refunds.filter((r) => r.status === "pending").length,
        refundsAmount: refunds.filter((r) => r.status === "processed").reduce((s, r) => s + r.amount, 0),
        failedPayments: payments.filter((p) => p.status === "failed" || p.status === "cancelled").length,
      },
      daily: [...dailyMap.values()],
      counters: [...counterMap.values()].sort((a, b) => b.revenue - a.revenue),
      passengers,
      staff,
      refunds,
      audit,
    },
  });
}
