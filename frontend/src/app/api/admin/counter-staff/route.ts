import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import connectDB from "@/lib/mongodb";
import UserRole from "@/models/UserRole";
import AuditLog from "@/models/AuditLog";
import { requireRole } from "@/lib/authz";
import { isAdminEmail } from "@/lib/admin-setup";

const schema = z.object({
  email: z.string().trim().email().max(160),
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(30).optional(),
  counterId: z.string().trim().min(1).max(60),
  isActive: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  const { response } = await requireRole(request, ["admin"]);
  if (response) return response;
  await connectDB();
  const items = await UserRole.find({ role: "counter" }).sort({ createdAt: -1 }).lean();
  return NextResponse.json({ success: true, data: items });
}

export async function POST(request: NextRequest) {
  const { session, response } = await requireRole(request, ["admin"]);
  if (response || !session?.user?.email) return response!;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ success: false, message: "Invalid staff data", errors: parsed.error.flatten() }, { status: 400 });
  if (isAdminEmail(parsed.data.email)) return NextResponse.json({ success: false, message: "Super Admin emails cannot be assigned counter staff roles" }, { status: 403 });
  await connectDB();
  try {
    const doc = await UserRole.create({ ...parsed.data, role: "counter", createdBy: session.user.email });
    await AuditLog.create({ actorEmail: session.user.email, actorRole: "admin", action: "CREATE_COUNTER_STAFF", entityType: "UserRole", entityId: String(doc._id), meta: { email: doc.email, counterId: doc.counterId } });
    return NextResponse.json({ success: true, message: "Counter staff account registered. They can sign in after creating a passenger auth account with this email.", data: doc }, { status: 201 });
  } catch (e: unknown) {
    const msg = (e as { code?: number })?.code === 11000 ? "This email is already registered" : "Failed to create staff record";
    return NextResponse.json({ success: false, message: msg }, { status: 400 });
  }
}
