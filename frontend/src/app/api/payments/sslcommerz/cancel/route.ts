import { NextRequest } from "next/server";
import { finalizeFailed } from "@/lib/sslcommerz";

export async function POST(request: NextRequest) {
  const form = await request.formData().catch(() => null);
  return finalizeFailed(String(form?.get("tran_id") ?? ""), "cancel");
}
