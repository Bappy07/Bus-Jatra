import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import connectDB from "@/lib/mongodb";
import Bus from "@/models/Bus";
import { requireRole } from "@/lib/authz";

const schema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  capacity: z.number().int().min(1).max(100).optional(),
  amenities: z.array(z.string().trim().max(40)).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { response } = await requireRole(request, ["admin"]);
  if (response) return response;
  const { id } = await context.params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ success: false, message: "Invalid data" }, { status: 400 });
  await connectDB();
  const doc = await Bus.findByIdAndUpdate(id, { $set: parsed.data }, { new: true });
  if (!doc) return NextResponse.json({ success: false, message: "Bus not found" }, { status: 404 });
  return NextResponse.json({ success: true, data: doc });
}
