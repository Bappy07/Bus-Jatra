import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import connectDB from "@/lib/mongodb";
import Operator from "@/models/Operator";
import { requireRole } from "@/lib/authz";

const schema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  email: z.string().trim().email().max(160).optional().or(z.literal("")),
  address: z.string().trim().max(300).optional().or(z.literal("")),
  isActive: z.boolean().optional(),
});

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { response } = await requireRole(request, ["admin"]);
  if (response) return response;
  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ success: false, message: "Invalid data" }, { status: 400 });
  await connectDB();
  const doc = await Operator.findByIdAndUpdate(id, { $set: parsed.data }, { new: true });
  if (!doc) return NextResponse.json({ success: false, message: "Operator not found" }, { status: 404 });
  return NextResponse.json({ success: true, data: doc });
}
