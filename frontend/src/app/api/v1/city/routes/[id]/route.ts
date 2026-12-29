
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/mongodb";
import Route from "@/models/Route";
import Stoppage from "@/models/Stoppage";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const updateRouteSchema = z
  .object({
    name: z.string().min(2).max(100).optional(),
    routeCode: z.string().min(2).max(20).optional(),
    startPoint: z.string().optional(),
    endPoint: z.string().optional(),
    stoppages: z
      .array(
        z.object({
          stoppageId: z.string(),
          sequence: z.number().int().min(1),
        })
      )
      .min(2)
      .optional(),
    totalDistanceKm: z.number().positive().optional(),
    estimatedDurationMinutes: z.number().int().positive().optional(),
  })
  .refine(
    (data) =>
      Object.values(data).some((value) => value !== undefined),
    { message: "At least one field is required" }
  );

// GET: Retrieve a single route
export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid route ID" },
        { status: 400 }
      );
    }

    const includePending = request.nextUrl.searchParams.get("includePending") === "true";
    const unauthorized = includePending ? await requireAdmin(request) : null;
    if (unauthorized) return unauthorized;

    await connectDB();

    const route = await Route.findOne({
      _id: id,
      isActive: true,
      ...(includePending ? {} : { verificationStatus: "verified" }),
    })
      .populate("startPoint", "name nameBn area location")
      .populate("endPoint", "name nameBn area location")
      .populate("stoppages.stoppageId", "name nameBn area location");

    if (!route) {
      return NextResponse.json(
        { success: false, message: "Route not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: route,
    });
  } catch (error) {
    console.error("GET Route by ID Error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to retrieve route" },
      { status: 500 }
    );
  }
}

// PATCH: Update a route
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
        { success: false, message: "Invalid route ID" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const validation = updateRouteSchema.safeParse(body);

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

    const updateData = validation.data;

    const stoppageIds: string[] = [];

    if (updateData.startPoint) {
      stoppageIds.push(updateData.startPoint);
    }

    if (updateData.endPoint) {
      stoppageIds.push(updateData.endPoint);
    }

    if (updateData.stoppages) {
      stoppageIds.push(
        ...updateData.stoppages.map((stop) => stop.stoppageId)
      );
    }

    if (
      stoppageIds.some(
        (stopId) => !mongoose.Types.ObjectId.isValid(stopId)
      )
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid stoppage ID" },
        { status: 400 }
      );
    }

    if (stoppageIds.length > 0) {
      const uniqueIds = [...new Set(stoppageIds)];

      const activeStoppages = await Stoppage.find({
        _id: { $in: uniqueIds },
        isActive: true,
      }).select("_id");

      if (activeStoppages.length !== uniqueIds.length) {
        return NextResponse.json(
          {
            success: false,
            message: "One or more stoppages do not exist or are inactive",
          },
          { status: 400 }
        );
      }
    }

    const updateFields: Record<string, unknown> = {
      ...updateData,
    };

    if (updateData.routeCode) {
      updateFields.routeCode = updateData.routeCode.toUpperCase();
    }

    const updatedRoute = await Route.findByIdAndUpdate(
      id,
      { $set: updateFields },
      {
        new: true,
        runValidators: true,
      }
    )
      .populate("startPoint", "name nameBn area location")
      .populate("endPoint", "name nameBn area location")
      .populate("stoppages.stoppageId", "name nameBn area location");

    if (!updatedRoute) {
      return NextResponse.json(
        { success: false, message: "Route not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Route updated successfully",
      data: updatedRoute,
    });
  } catch (error) {
    console.error("PATCH Route Error:", error);

    if ((error as { code?: number }).code === 11000) {
      return NextResponse.json(
        { success: false, message: "Route code already exists" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { success: false, message: "Failed to update route" },
      { status: 500 }
    );
  }
}

// DELETE: Soft deactivate a route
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
        { success: false, message: "Invalid route ID" },
        { status: 400 }
      );
    }

    await connectDB();

    const deletedRoute = await Route.findByIdAndUpdate(
      id,
      { $set: { isActive: false } },
      { new: true }
    );

    if (!deletedRoute) {
      return NextResponse.json(
        { success: false, message: "Route not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Route deactivated successfully",
      data: deletedRoute,
    });
  } catch (error) {
    console.error("DELETE Route Error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to deactivate route" },
      { status: 500 }
    );
  }
}
