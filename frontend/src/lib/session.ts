import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export async function requireSession(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user) {
      return {
        session: null,
        response: NextResponse.json({ success: false, message: "Authentication required" }, { status: 401 }),
      };
    }
    return { session, response: null };
  } catch {
    return {
      session: null,
      response: NextResponse.json({ success: false, message: "Unable to verify session" }, { status: 500 }),
    };
  }
}
