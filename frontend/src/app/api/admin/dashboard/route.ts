import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Booking from "@/models/Booking";
import Payment from "@/models/Payment";
import Refund from "@/models/Refund";
import Trip from "@/models/Trip";
import Bus from "@/models/Bus";
import Route from "@/models/Route";
import Stoppage from "@/models/Stoppage";
import Operator from "@/models/Operator";
import UserRole from "@/models/UserRole";
import AuditLog from "@/models/AuditLog";
import { requireRole } from "@/lib/authz";

export async function GET(request: NextRequest) {
  const { response } = await requireRole(request, ["admin"]);
  if (response) return response;
  await connectDB();
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  const [trips, buses, routes, stoppages, operators, staff, bookings, payments, refunds, audit, revenueAgg, todayAgg] = await Promise.all([
    Trip.countDocuments(),
    Bus.countDocuments(),
    Route.countDocuments(),
    Stoppage.countDocuments(),
    Operator.countDocuments(),
    UserRole.countDocuments({ role: "counter", isActive: true }),
    Booking.find().sort({ createdAt: -1 }).limit(50).lean(),
    Payment.find().sort({ createdAt: -1 }).limit(50).lean(),
    Refund.find().sort({ createdAt: -1 }).limit(50).lean(),
    AuditLog.find().sort({ createdAt: -1 }).limit(50).lean(),
    Booking.aggregate([
      { $match: { status: "confirmed" } },
      { $group: { _id: "$paymentMethod", total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
    Booking.aggregate([
      { $match: { createdAt: { $gte: start } } },
      { $group: { _id: "$status", count: { $sum: 1 }, amount: { $sum: "$amount" } } },
    ]),
  ]);

  const counterSales = revenueAgg.find((r) => r._id === "cash")?.total ?? 0;
  const onlineSales = revenueAgg.find((r) => r._id === "online")?.total ?? 0;
  const todayConfirmed = todayAgg.find((r) => r._id === "confirmed") ?? { count: 0, amount: 0 };

  return NextResponse.json({
    success: true,
    data: {
      counts: {
        trips,
        buses,
        routes,
        stoppages,
        operators,
        counterStaff: staff,
        bookings: await Booking.countDocuments(),
        todayBookings: todayAgg.reduce((sum, r) => sum + r.count, 0),
        confirmed: await Booking.countDocuments({ status: "confirmed" }),
        cancelled: await Booking.countDocuments({ status: "cancelled" }),
        pendingOnline: await Booking.countDocuments({ status: "pending" }),
      },
      revenue: {
        total: counterSales + onlineSales,
        counterSales,
        onlineSales,
        today: todayConfirmed.amount,
        todayTickets: todayConfirmed.count,
      },
      bookings,
      payments,
      refunds,
      audit,
    },
  });
}
