import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import connectDB from "@/lib/mongodb";
import Operator from "@/models/Operator";
import { requireRole } from "@/lib/authz";
import { audit } from "@/lib/audit";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  code: z.string().trim().min(2).max(30),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  email: z.string().trim().email().max(160).optional().or(z.literal("")),
  address: z.string().trim().max(300).optional().or(z.literal("")),
  isActive: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  const { response } = await requireRole(request, ["admin"]);
  if (response) return response;
  await connectDB();
  const items = await Operator.find().sort({ createdAt: -1 }).lean();
  return NextResponse.json({ success: true, data: items });
}

export async function POST(request: NextRequest) {
  const { session, response } = await requireRole(request, ["admin"]);
  if (response || !session?.user?.email) return response!;
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ success: false, message: "Invalid operator data", errors: parsed.error.flatten() }, { status: 400 });
  await connectDB();
  try {
    const doc = await Operator.create({ ...parsed.data, code: parsed.data.code.toUpperCase(), email: parsed.data.email || undefined });
    await audit(session.user.email, "CREATE_OPERATOR", "Operator", String(doc._id), { name: doc.name, code: doc.code });
    return NextResponse.json({ success: true, data: doc }, { status: 201 });
  } catch (e: unknown) {
    const msg = (e as { code?: number })?.code === 11000 ? "Operator code already exists" : "Failed to create operator";
    return NextResponse.json({ success: false, message: msg }, { status: 400 });
  }
}
