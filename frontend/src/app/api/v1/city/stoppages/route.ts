
import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Stoppage from "@/models/Stoppage";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";

const stoppageSchema = z.object({
  name: z.string().min(2).max(100),
  nameBn: z.string().max(100).optional(),
  area: z.string().max(100).optional(),
  coordinates: z.tuple([
    z.number().min(-180).max(180),
    z.number().min(-90).max(90),
  ]),
  source: z.enum(["osm", "manual", "operator"]).optional(),
});

// GET: Get all active stoppages
export async function GET(request: NextRequest) {
  try {
    const includePending =
      request.nextUrl.searchParams.get("includePending") === "true";
    const adminResponse = includePending ? await requireAdmin(request) : null;
    if (adminResponse) return adminResponse;

    await connectDB();

    const stoppages = await Stoppage.find({
      isActive: true,
      ...(includePending ? {} : { verificationStatus: "verified" }),
    }).sort({ createdAt: -1 });

    return NextResponse.json({
      success: true,
      count: stoppages.length,
      data: stoppages,
    });
  } catch (error) {
    console.error("GET Stoppages Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to retrieve stoppages",
      },
      { status: 500 }
    );
  }
}

// POST: Create new stoppage
export async function POST(request: NextRequest) {
  try {
    const unauthorized = await requireAdmin(request);
    if (unauthorized) return unauthorized;

    await connectDB();

    const body = await request.json();

    const validation = stoppageSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Validation failed",
          errors: validation.error.flatten(),
        },
        { status: 400 }
      );
    }

    const {
      name,
      nameBn,
      area,
      coordinates,
      source,
    } = validation.data;

    const stoppage = await Stoppage.create({
      name,
      nameBn,
      area,
      location: {
        type: "Point",
        coordinates,
      },
      source: source ?? "manual",
      verificationStatus: "pending",
      isActive: true,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Stoppage created successfully",
        data: stoppage,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST Stoppage Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to create stoppage",
      },
      { status: 500 }
    );
  }
}
