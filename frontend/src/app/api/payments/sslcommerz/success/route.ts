import { NextRequest, NextResponse } from "next/server";
import { finalizePayment } from "@/lib/sslcommerz";

export async function POST(request: NextRequest) {
  const form = await request.formData().catch(() => null);
  const tranId = String(form?.get("tran_id") ?? "");
  const valId = String(form?.get("val_id") ?? "");
  if (!tranId || !valId) return NextResponse.json({ success: false, message: "Missing transaction or validation ID" }, { status: 400 });
  const result = await finalizePayment(tranId, valId, String(form?.get("status") ?? "SUCCESS"), String(form?.get("amount") ?? ""));
  if (!result.success) return NextResponse.json({ success: false, message: result.message }, { status: 400 });
  return NextResponse.redirect(new URL(result.redirect || "/my-bookings", request.url));
}
