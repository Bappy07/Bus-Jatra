import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Booking from "@/models/Booking";
import UserRole from "@/models/UserRole";
import "@/models/Route";
import "@/models/Stoppage";
import "@/models/Bus";
import { requireRole } from "@/lib/authz";

export async function GET(request: NextRequest) {
  const { session, role, response } = await requireRole(request, ["counter", "admin"]);
  if (response || !session?.user?.email) return response!;
  await connectDB();
  const email = session.user.email.toLowerCase();
  const staff = role === "counter" ? await UserRole.findOne({ email, isActive: true }).lean() : null;

  // Counter staff only see tickets sold by their own account/counter.
  const filter: Record<string, unknown> = role === "admin" ? {} : { soldBy: email };
  const query = request.nextUrl.searchParams.get("query")?.trim().toLowerCase();
  if (query) {
    filter.$or = [
      { reference: query.toUpperCase() },
      { ticketNumber: query.toUpperCase() },
      { "passenger.phone": query },
      { "passenger.name": new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") },
    ];
  }

  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const [sales, todaySales] = await Promise.all([
    Booking.find(filter).sort({ createdAt: -1 }).limit(100).lean(),
    Booking.find({ ...filter, status: "confirmed", createdAt: { $gte: start } }).lean(),
  ]);

  return NextResponse.json({
    success: true,
    data: {
      counterId: staff?.counterId ?? "ALL",
      staffName: staff?.name ?? session.user.name,
      ticketsToday: todaySales.length,
      revenueToday: todaySales.reduce((sum, b) => sum + b.amount, 0),
      sales,
    },
  });
}
