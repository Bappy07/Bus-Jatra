import { NextRequest, NextResponse } from "next/server";
import { finalizePayment, finalizeFailed } from "@/lib/sslcommerz";

export async function POST(request: NextRequest) {
  const form = await request.formData().catch(() => null);
  const tranId = String(form?.get("tran_id") ?? "");
  if (!tranId) return NextResponse.json({ success: false, message: "Missing transaction ID" }, { status: 400 });
  const status = String(form?.get("status") ?? "");
  const valId = String(form?.get("val_id") ?? "");
  if (status === "VALID" || status === "SUCCESS") {
    if (!valId) return NextResponse.json({ success: false, message: "Missing validation ID" }, { status: 400 });
    const result = await finalizePayment(tranId, valId, status, String(form?.get("amount") ?? ""));
    return result.success ? NextResponse.json({ success: true }) : NextResponse.json({ success: false, message: result.message }, { status: 400 });
  }
  return finalizeFailed(tranId, "fail");
}
