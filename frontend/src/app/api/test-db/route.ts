
import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import { requireAdmin } from "@/lib/admin-auth";

export async function GET(request: NextRequest) {
  const unauthorized = await requireAdmin(request);
  if (unauthorized) return unauthorized;
  try {
    await connectDB();

    return NextResponse.json({
      success: true,
      message: "MongoDB Connected Successfully!",
      database: "BUS JATRA",
    });
  } catch (error) {
    console.error("MongoDB Connection Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "MongoDB Connection Failed!",
      },
      { status: 500 }
    );
  }
}
