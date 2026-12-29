import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import connectDB from "@/lib/mongodb";
import Bus from "@/models/Bus";
import Operator from "@/models/Operator";
import { requireRole } from "@/lib/authz";
import { audit } from "@/lib/audit";

const seatSchema = z.object({ label: z.string().trim().min(1), row: z.number().int().min(1), column: z.number().int().min(1), type: z.enum(["standard","premium","disabled"]).default("standard") });
const schema = z.object({
  operatorId: z.string().min(1),
  registrationNumber: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(100),
  capacity: z.number().int().min(1).max(100).optional(),
  seatLayout: z.array(seatSchema).min(1).optional(),
  rows: z.number().int().min(1).max(20).optional(),
  cols: z.number().int().min(1).max(6).optional(),
  amenities: z.array(z.string().trim().max(40)).optional(),
  isActive: z.boolean().optional(),
});

function generateSeats(rows: number, cols: number) {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const seats = [] as {label:string;row:number;column:number;type:"standard"}[];
  for (let r=1;r<=rows;r++) for (let c=1;c<=cols;c++) seats.push({ label: `${letters[(r-1)%26]}${c}`, row:r, column:c, type:"standard" });
  return seats;
}

export async function GET(request: NextRequest) {
  const { response } = await requireRole(request, ["admin"]);
  if (response) return response;
  await connectDB();
  const items = await Bus.find().populate("operatorId", "name code").sort({ createdAt: -1 }).lean();
  return NextResponse.json({ success: true, data: items });
}

export async function POST(request: NextRequest) {
  const { session, response } = await requireRole(request, ["admin"]);
  if (response || !session?.user?.email) return response!;
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ success: false, message: "Invalid bus data", errors: parsed.error.flatten() }, { status: 400 });
  await connectDB();
  const op = await Operator.findById(parsed.data.operatorId).lean();
  if (!op) return NextResponse.json({ success: false, message: "Operator not found" }, { status: 400 });
  const seatLayout = parsed.data.seatLayout?.length ? parsed.data.seatLayout : (parsed.data.rows && parsed.data.cols ? generateSeats(parsed.data.rows, parsed.data.cols) : null);
  if (!seatLayout) return NextResponse.json({ success: false, message: "Provide seatLayout or rows and cols" }, { status: 400 });
  if (new Set(seatLayout.map((s) => s.label)).size !== seatLayout.length) {
    return NextResponse.json({ success: false, message: "Seat layout contains duplicate labels" }, { status: 400 });
  }
  try {
    const doc = await Bus.create({
      operatorId: parsed.data.operatorId,
      registrationNumber: parsed.data.registrationNumber.toUpperCase(),
      name: parsed.data.name,
      capacity: parsed.data.capacity ?? seatLayout.length,
      seatLayout,
      amenities: parsed.data.amenities ?? [],
      isActive: parsed.data.isActive ?? true,
    });
    await audit(session.user.email, "CREATE_BUS", "Bus", String(doc._id), { name: doc.name, registrationNumber: doc.registrationNumber, seats: seatLayout.length });
    return NextResponse.json({ success: true, data: doc }, { status: 201 });
  } catch (e: unknown) {
    const msg = (e as { code?: number })?.code === 11000 ? "Registration number already exists" : "Failed to create bus";
    return NextResponse.json({ success: false, message: msg }, { status: 400 });
  }
}
