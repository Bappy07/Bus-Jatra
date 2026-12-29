
import { NextRequest, NextResponse } from "next/server";
import { parse } from "csv-parse/sync";
import { z } from "zod";

import connectDB from "@/lib/mongodb";
import Stoppage from "@/models/Stoppage";
import { requireAdmin } from "@/lib/admin-auth";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 2 * 1024 * 1024;
const MAX_ROWS = 500;

const rowSchema = z.object({
  name: z.string().trim().min(2).max(100),
  nameBn: z.string().trim().max(100).optional(),
  area: z.string().trim().max(100).optional(),
  longitude: z.number().finite().min(-180).max(180),
  latitude: z.number().finite().min(-90).max(90),
  source: z.enum(["osm", "manual", "operator"]).default("manual"),
});

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalize(value: string | undefined) {
  return (value || "").trim().toLowerCase();
}

export async function POST(request: NextRequest) {
  try {
    const unauthorized = await requireAdmin(request);
    if (unauthorized) return unauthorized;

    // 1. Validate Content-Type
    const contentType = request.headers.get("content-type") || "";

    if (!contentType.toLowerCase().includes("multipart/form-data")) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid Content-Type.",
          receivedContentType: contentType,
          instruction:
            "Postman > Body > form-data. Set key 'file' to type File. Remove manually configured Content-Type headers and let Postman generate the multipart boundary.",
        },
        { status: 400 }
      );
    }

    // 2. Read uploaded form
    let formData: FormData;

    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: "Could not read multipart form data.",
          instruction:
            "Upload the CSV using Postman Body > form-data.",
        },
        { status: 400 }
      );
    }

    const file = formData.get("file");

    // 3. Validate file
    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          success: false,
          message: "CSV file is missing.",
          instruction:
            "Use form-data key 'file' and select File as its type.",
        },
        { status: 400 }
      );
    }

    if (!file.name.toLowerCase().endsWith(".csv")) {
      return NextResponse.json(
        {
          success: false,
          message: "Only CSV files are supported.",
        },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Uploaded CSV file is empty.",
        },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          success: false,
          message: "CSV file must be smaller than 2 MB.",
          maxSizeMB: 2,
        },
        { status: 400 }
      );
    }

    // 4. Parse CSV
    const csvText = await file.text();

    let records: Record<string, string>[];

    try {
      records = parse(csvText, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
        bom: true,
        relax_column_count: false,
      });
    } catch (error) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid CSV format.",
          details:
            error instanceof Error
              ? error.message
              : "CSV parsing failed.",
        },
        { status: 400 }
      );
    }

    if (records.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "CSV contains no data rows.",
        },
        { status: 400 }
      );
    }

    if (records.length > MAX_ROWS) {
      return NextResponse.json(
        {
          success: false,
          message: `Maximum ${MAX_ROWS} rows allowed per upload.`,
          received: records.length,
        },
        { status: 400 }
      );
    }

    // 5. Validate CSV headers
    const requiredHeaders = [
      "name",
      "longitude",
      "latitude",
    ];

    const headers = Object.keys(records[0]);

    const missingHeaders = requiredHeaders.filter(
      (header) => !headers.includes(header)
    );

    if (missingHeaders.length > 0) {
      return NextResponse.json(
        {
          success: false,
          message: "CSV is missing required columns.",
          missingHeaders,
          expectedHeaders:
            "name,nameBn,area,longitude,latitude,source",
        },
        { status: 400 }
      );
    }

    // 6. Connect MongoDB
    await connectDB();

    const results: {
      row: number;
      status: "created" | "duplicate" | "failed";
      message: string;
      data?: unknown;
      errors?: unknown;
    }[] = [];

    const seenInBatch = new Set<string>();

    // 7. Process rows
    for (let i = 0; i < records.length; i++) {
      const raw = records[i];

      const validation = rowSchema.safeParse({
        name: raw.name,
        nameBn: raw.nameBn || undefined,
        area: raw.area || undefined,
        longitude: Number(raw.longitude),
        latitude: Number(raw.latitude),
        source: raw.source || "manual",
      });

      if (!validation.success) {
        results.push({
          row: i + 2,
          status: "failed",
          message: "Invalid CSV row.",
          errors: validation.error.flatten(),
        });

        continue;
      }

      const item = validation.data;

      // 8. Detect duplicate in uploaded file
      const duplicateKey = `${normalize(item.name)}::${normalize(
        item.area
      )}`;

      if (seenInBatch.has(duplicateKey)) {
        results.push({
          row: i + 2,
          status: "duplicate",
          message: "Duplicate found inside this CSV file.",
        });

        continue;
      }

      seenInBatch.add(duplicateKey);

      // 9. Detect duplicate in database
      const existing = await Stoppage.findOne({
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

      if (existing) {
        results.push({
          row: i + 2,
          status: "duplicate",
          message: "Stoppage already exists in database.",
          data: {
            id: existing._id,
            name: existing.name,
            area: existing.area,
          },
        });

        continue;
      }

      // 10. Save to MongoDB
      try {
        const stoppage = await Stoppage.create({
          name: item.name,
          nameBn: item.nameBn,
          area: item.area,
          location: {
            type: "Point",
            coordinates: [
              item.longitude,
              item.latitude,
            ],
          },
          source: item.source,
          verificationStatus: "pending",
          isActive: true,
        });

        results.push({
          row: i + 2,
          status: "created",
          message: "Stoppage imported successfully.",
          data: {
            id: stoppage._id,
            name: stoppage.name,
            nameBn: stoppage.nameBn,
            area: stoppage.area,
            coordinates: stoppage.location.coordinates,
            verificationStatus:
              stoppage.verificationStatus,
          },
        });
      } catch (error) {
        console.error(
          `CSV Import Row ${i + 2} Error:`,
          error
        );

        results.push({
          row: i + 2,
          status: "failed",
          message: "Failed to save this stoppage.",
          errors:
            error instanceof Error
              ? error.message
              : "Unknown database error.",
        });
      }
    }

    // 11. Summary
    const created = results.filter(
      (item) => item.status === "created"
    ).length;

    const duplicates = results.filter(
      (item) => item.status === "duplicate"
    ).length;

    const failed = results.filter(
      (item) => item.status === "failed"
    ).length;

    // 12. Final response
    return NextResponse.json(
      {
        success: failed === 0,
        message: "CSV import processing completed.",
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
    console.error("CSV Import Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to import CSV file.",
        details:
          error instanceof Error
            ? error.message
            : "Unknown server error.",
      },
      { status: 500 }
    );
  }
}
