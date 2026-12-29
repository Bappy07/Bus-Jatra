
import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Stoppage from "@/models/Stoppage";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";

const stoppageSchema = z.object({
  name: z.string().trim().min(2).max(100),
  nameBn: z.string().trim().max(100).optional(),
  area: z.string().trim().max(100).optional(),
  coordinates: z.tuple([
    z.number().finite().min(-180).max(180),
    z.number().finite().min(-90).max(90),
  ]),
  source: z.enum(["osm", "manual", "operator"]).optional(),
});

const batchSchema = z.object({
  stoppages: z.array(z.unknown()).min(1).max(100),
});

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function POST(request: NextRequest) {
  try {
    const unauthorized = await requireAdmin(request);
    if (unauthorized) return unauthorized;

    const body = await request.json();

    const batchValidation = batchSchema.safeParse(body);

    if (!batchValidation.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Provide between 1 and 100 stoppages in the stoppages array.",
          errors: batchValidation.error.flatten(),
        },
        { status: 400 }
      );
    }

    await connectDB();

    const results: {
      index: number;
      status: "created" | "duplicate" | "failed";
      message: string;
      data?: unknown;
      errors?: unknown;
    }[] = [];

    const seenInBatch = new Set<string>();

    for (let i = 0; i < batchValidation.data.stoppages.length; i++) {
      const validation = stoppageSchema.safeParse(
        batchValidation.data.stoppages[i]
      );

      if (!validation.success) {
        results.push({
          index: i,
          status: "failed",
          message: "Validation failed",
          errors: validation.error.flatten(),
        });
        continue;
      }

      const item = validation.data;

      const normalizedName = item.name.toLowerCase();
      const normalizedArea = (item.area || "").toLowerCase();

      const duplicateKey = `${normalizedName}::${normalizedArea}`;

      // Check duplicates inside the current batch
      if (seenInBatch.has(duplicateKey)) {
        results.push({
          index: i,
          status: "duplicate",
          message: "Duplicate stoppage found in this batch.",
        });
        continue;
      }

      seenInBatch.add(duplicateKey);

      // Check whether this stoppage already exists in MongoDB
      const existingStoppage = await Stoppage.findOne({
        name: {
          $regex: `^${escapeRegex(item.name)}$`,
          $options: "i",
        },
        area: item.area
          ? {
              $regex: `^${escapeRegex(item.area)}$`,
              $options: "i",
            }
          : { $in: [null, ""] },
      });

      if (existingStoppage) {
        results.push({
          index: i,
          status: "duplicate",
          message: "This stoppage already exists in the database.",
          data: {
            id: existingStoppage._id,
            name: existingStoppage.name,
            area: existingStoppage.area,
          },
        });
        continue;
      }

      try {
        const stoppage = await Stoppage.create({
          name: item.name,
          nameBn: item.nameBn,
          area: item.area,
          location: {
            type: "Point",
            coordinates: item.coordinates,
          },
          source: item.source || "manual",
          verificationStatus: "pending",
          isActive: true,
        });

        results.push({
          index: i,
          status: "created",
          message: "Stoppage created successfully.",
          data: stoppage,
        });
      } catch (error) {
        console.error(`Bulk Stoppage Item ${i} Error:`, error);

        results.push({
          index: i,
          status: "failed",
          message: "Failed to save this stoppage.",
        });
      }
    }

    const created = results.filter(
      (item) => item.status === "created"
    ).length;

    const duplicates = results.filter(
      (item) => item.status === "duplicate"
    ).length;

    const failed = results.filter(
      (item) => item.status === "failed"
    ).length;

    return NextResponse.json(
      {
        success: failed === 0,
        message: "Bulk stoppage processing completed.",
        summary: {
          total: results.length,
          created,
          duplicates,
          failed,
        },
        results,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Bulk Stoppage API Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to process bulk stoppages.",
      },
      { status: 500 }
    );
  }
}
