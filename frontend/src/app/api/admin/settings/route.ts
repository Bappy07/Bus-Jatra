import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import connectDB from "@/lib/mongodb";
import SystemSetting from "@/models/SystemSetting";
import AuditLog from "@/models/AuditLog";
import { requireRole } from "@/lib/authz";
import { getSettings, DEFAULT_SETTINGS } from "@/lib/settings";

const schema = z.object({
  holdMinutes: z.number().int().min(1).max(60),
  bookingWindowMinutes: z.number().int().min(0).max(240),
  cancellationHours: z.number().int().min(0).max(72),
  fullRefundHours: z.number().int().min(1).max(168),
  supportPhone: z.string().trim().max(50),
  supportEmail: z.string().trim().max(160),
  maintenanceMode: z.boolean(),
});

export async function GET(request: NextRequest) {
  const { response } = await requireRole(request, ["admin"]);
  if (response) return response;
  return NextResponse.json({ success: true, data: await getSettings(), defaults: DEFAULT_SETTINGS });
}

export async function PATCH(request: NextRequest) {
  const { session, response } = await requireRole(request, ["admin"]);
  if (response || !session?.user?.email) return response!;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ success: false, message: "Invalid settings", errors: parsed.error.flatten() }, { status: 400 });
  if (parsed.data.fullRefundHours < parsed.data.cancellationHours) {
    return NextResponse.json({ success: false, message: "Full refund hours must be >= cancellation cutoff hours" }, { status: 400 });
  }
  await connectDB();
  const entries = Object.entries(parsed.data).map(([key, value]) => ({
    key,
    value: String(value),
    updatedBy: session.user.email.toLowerCase(),
  }));
  await SystemSetting.bulkWrite(
    entries.map((entry) => ({
      updateOne: { filter: { key: entry.key }, update: { $set: entry }, upsert: true },
    }))
  );
  await AuditLog.create({
    actorEmail: session.user.email.toLowerCase(),
    actorRole: "admin",
    action: "UPDATE_SETTINGS",
    entityType: "SystemSetting",
    meta: parsed.data,
  });
  return NextResponse.json({ success: true, data: await getSettings() });
}
