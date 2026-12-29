import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { requireRole } from "@/lib/authz";
import { adminEmails, hasValidSetupToken } from "@/lib/admin-setup";
import connectDB from "@/lib/mongodb";
import UserRole from "@/models/UserRole";
import AuditLog from "@/models/AuditLog";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(128),
  setupToken: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Name, valid admin email and password (min 8 characters) are required" }, { status: 400 });
  }
  const { name, password, setupToken } = parsed.data;
  const email = parsed.data.email.toLowerCase();

  if (!adminEmails().includes(email)) {
    return NextResponse.json({ success: false, message: "Email is not in ADMIN_EMAILS" }, { status: 403 });
  }

  // Allow either a valid ADMIN_SETUP_TOKEN or an already-authenticated Super Admin.
  const tokenOk = hasValidSetupToken(setupToken);
  const adminSession = tokenOk ? null : await requireRole(request, ["admin"]);
  if (!tokenOk && (!adminSession || adminSession.response)) {
    return NextResponse.json({ success: false, message: "Valid ADMIN_SETUP_TOKEN or an authenticated Super Admin session is required" }, { status: 403 });
  }
  const actorEmail = tokenOk ? "bootstrap" : adminSession?.session?.user.email ?? "bootstrap";

  try {
    await connectDB();
    globalThis.__busJatraAdminBootstrap = true;
    const result = await auth.api.signUpEmail({ body: { name, email, password } });
    await UserRole.findOneAndUpdate(
      { email },
      { $set: { role: "admin", name, isActive: true, createdBy: actorEmail } },
      { upsert: true }
    );
    await AuditLog.create({
      actorEmail,
      actorRole: "admin",
      action: tokenOk ? "BOOTSTRAP_SUPER_ADMIN" : "CREATE_SUPER_ADMIN",
      entityType: "User",
      entityId: result.user?.id,
      meta: { email },
    });
    return NextResponse.json({ success: true, message: "Super Admin account created. You can now sign in at /admin/login.", data: { id: result.user?.id, email } }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to create Super Admin account";
    const status = /already exists|duplicate/i.test(message) ? 409 : 400;
    return NextResponse.json({ success: false, message }, { status });
  } finally {
    globalThis.__busJatraAdminBootstrap = false;
  }
}
