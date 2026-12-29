import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/authz";

export async function requireAdmin(
  request: NextRequest
): Promise<NextResponse | null> {
  const { response } = await requireRole(request, ["admin"]);
  return response;
}
