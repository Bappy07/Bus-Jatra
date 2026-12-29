import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import connectDB from "@/lib/mongodb";
import UserRole from "@/models/UserRole";
import AuditLog from "@/models/AuditLog";
import { requireRole } from "@/lib/authz";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { session, response } = await requireRole(request, ["admin"]);
  if (response || !session?.user?.email) return response!;
  const { id } = await context.params;
  const parsed = z.object({ isActive: z.boolean(), counterId: z.string().trim().min(1).max(60).optional() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ success: false, message: "Invalid data" }, { status: 400 });
  await connectDB();
  const doc = await UserRole.findOneAndUpdate({ _id: id, role: "counter" }, { $set: parsed.data }, { new: true });
  if (!doc) return NextResponse.json({ success: false, message: "Counter staff not found" }, { status: 404 });
  await AuditLog.create({ actorEmail: session.user.email, actorRole: "admin", action: "UPDATE_COUNTER_STAFF", entityType: "UserRole", entityId: id, meta: parsed.data });
  return NextResponse.json({ success: true, data: doc });
}
