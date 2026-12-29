import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import connectDB from "@/lib/mongodb";
import UserRole from "@/models/UserRole";

export type AppRole = "admin" | "counter" | "passenger";

function adminEmails() {
  return (process.env.ADMIN_EMAILS ?? process.env.ADMIN_EMAIL ?? "")
    .split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
}

export async function getAuthSession(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers });
  return session;
}

export async function resolveRole(email?: string | null): Promise<AppRole> {
  const normalized = (email ?? "").toLowerCase().trim();
  if (!normalized) return "passenger";
  if (adminEmails().includes(normalized)) return "admin";
  await connectDB();
  const record = await UserRole.findOne({ email: normalized, isActive: true }).lean();
  if (record?.role === "counter" || record?.role === "admin") return record.role;
  return "passenger";
}

export async function requireRole(request: NextRequest, roles: AppRole[]) {
  try {
    const session = await getAuthSession(request);
    if (!session?.user?.email) {
      return { session: null, role: null as AppRole | null, response: NextResponse.json({ success: false, message: "Authentication required" }, { status: 401 }) };
    }
    const role = await resolveRole(session.user.email);
    if (!roles.includes(role)) {
      return { session: null, role, response: NextResponse.json({ success: false, message: "Access denied" }, { status: 403 }) };
    }
    return { session, role, response: null };
  } catch {
    return { session: null, role: null as AppRole | null, response: NextResponse.json({ success: false, message: "Unable to verify session" }, { status: 500 }) };
  }
}
