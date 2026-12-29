
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/mongodb";
import Stoppage from "@/models/Stoppage";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";

type RouteContext = {
  params: Promise<{ id: string }>;
};

// Validation schema for updating stoppage
const updateStoppageSchema = z
  .object({
    name: z.string().min(2).max(100).optional(),
    nameBn: z.string().max(100).optional(),
    area: z.string().max(100).optional(),
    coordinates: z
      .tuple([
        z.number().min(-180).max(180),
        z.number().min(-90).max(90),
      ])
      .optional(),
    verificationStatus: z.enum(["pending", "verified", "rejected"]).optional(),
  })
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    { message: "At least one field is required" }
  );

// GET: Retrieve a single stoppage by ID
export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid stoppage ID" },
        { status: 400 }
      );
    }

    const includePending = request.nextUrl.searchParams.get("includePending") === "true";
    const unauthorized = includePending ? await requireAdmin(request) : null;
    if (unauthorized) return unauthorized;

    await connectDB();

    const stoppage = await Stoppage.findOne({
      _id: id,
      isActive: true,
      ...(includePending ? {} : { verificationStatus: "verified" }),
    });

    if (!stoppage) {
      return NextResponse.json(
        { success: false, message: "Stoppage not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: stoppage,
    });
  } catch (error) {
    console.error("GET Stoppage by ID Error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to retrieve stoppage" },
      { status: 500 }
    );
  }
}

// PATCH: Update a single stoppage
export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const unauthorized = await requireAdmin(request);
    if (unauthorized) return unauthorized;

    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid stoppage ID" },
        { status: 400 }
      );
    }

    const body = await request.json();

    const validation = updateStoppageSchema.safeParse(body);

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

    await connectDB();

    const updateData = { ...validation.data };

    const updateFields: Record<string, unknown> = {};

    if (updateData.name !== undefined) {
      updateFields.name = updateData.name;
    }

    if (updateData.nameBn !== undefined) {
      updateFields.nameBn = updateData.nameBn;
    }

    if (updateData.area !== undefined) {
      updateFields.area = updateData.area;
    }

    if (updateData.coordinates !== undefined) {
      updateFields.location = {
        type: "Point",
        coordinates: updateData.coordinates,
      };
    }

    if (updateData.verificationStatus !== undefined) {
      updateFields.verificationStatus = updateData.verificationStatus;
      updateFields.verifiedAt =
        updateData.verificationStatus === "verified" ? new Date() : undefined;
    }

    const updatedStoppage = await Stoppage.findByIdAndUpdate(
      id,
      { $set: updateFields },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedStoppage) {
      return NextResponse.json(
        { success: false, message: "Stoppage not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Stoppage updated successfully",
      data: updatedStoppage,
    });
  } catch (error) {
    console.error("PATCH Stoppage Error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to update stoppage" },
      { status: 500 }
    );
  }
}


 // DELETE: Soft delete a stoppage
export async function DELETE(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const unauthorized = await requireAdmin(request);
    if (unauthorized) return unauthorized;

    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid stoppage ID",
        },
        { status: 400 }
      );
    }

    await connectDB();

    const stoppage = await Stoppage.findByIdAndUpdate(
      id,
      { $set: { isActive: false } },
      { new: true }
    );

    if (!stoppage) {
      return NextResponse.json(
        {
          success: false,
          message: "Stoppage not found",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Stoppage deactivated successfully",
      data: stoppage,
    });
  } catch (error) {
    console.error("DELETE Stoppage Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to deactivate stoppage",
      },
      { status: 500 }
    );
  }
}
