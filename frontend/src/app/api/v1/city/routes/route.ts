
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/mongodb";
import Route from "@/models/Route";
import Stoppage from "@/models/Stoppage";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";

const routeSchema = z.object({
  name: z.string().trim().min(2).max(100),
  routeCode: z.string().trim().min(2).max(20),
  operator: z.string().trim().max(100).optional(),
  startPoint: z.string(),
  endPoint: z.string(),
  stoppages: z.array(
    z.object({
      stoppageId: z.string(),
      sequence: z.number().int().min(1),
      distanceFromStartKm: z.number().nonnegative().optional(),
      estimatedFare: z.number().nonnegative().optional(),
    })
  ).min(2),
  totalDistanceKm: z.number().positive(),
  estimatedDurationMinutes: z.number().int().positive().optional(),
  source: z.enum(["osm", "manual", "operator"]).optional(),
});

// Moumita Bus: Chasara → Chandra
// Distances and fares are cumulative estimates.
const moumitaStops = [
  { name: "Narayanganj Chasara", distance: 0, fare: 0 },
  { name: "Shibu Market", distance: 2.5, fare: 10 },
  { name: "Jalkuri", distance: 4.7, fare: 13 },
  { name: "Signboard", distance: 8.1, fare: 22 },
  { name: "Matuail", distance: 9.6, fare: 26 },
  { name: "Rayerbag", distance: 10.7, fare: 29 },
  { name: "Shanir Akhra", distance: 11.7, fare: 32 },
  { name: "Jatrabari", distance: 13, fare: 35 },
  { name: "Sayedabad", distance: 13.9, fare: 37 },
  { name: "Gulistan", distance: 16.7, fare: 45 },
  { name: "Chankharpul", distance: 18, fare: 49 },
  { name: "Bakshibazar", distance: 18.8, fare: 51 },
  { name: "Dhakeswari Mandir", distance: 19.4, fare: 52 },
  { name: "Azimpur", distance: 20.1, fare: 54 },
  { name: "Nilkhet", distance: 20.8, fare: 56 },
  { name: "New Market", distance: 21, fare: 57 },
  { name: "Dhaka College", distance: 21.3, fare: 57 },
  { name: "City College", distance: 21.8, fare: 59 },
  { name: "Kalabagan", distance: 23, fare: 62 },
  { name: "Dhanmondi 32", distance: 23.5, fare: 64 },
  { name: "Sobhanbag", distance: 23.8, fare: 64 },
  { name: "Dhanmondi 27", distance: 24.1, fare: 65 },
  { name: "Asad Gate", distance: 24.7, fare: 67 },
  { name: "College Gate", distance: 25.6, fare: 69 },
  { name: "Shishumela", distance: 25.9, fare: 70 },
  { name: "Shyamoli", distance: 26.3, fare: 71 },
  { name: "Kalyanpur", distance: 26.9, fare: 73 },
  { name: "Darussalam", distance: 27.8, fare: 75 },
  { name: "Technical", distance: 27.9, fare: 75 },
  { name: "Mazar Road", distance: 29.8, fare: 81 },
  { name: "Gabtoli", distance: 29.9, fare: 81 },
  { name: "Amin Bazar", distance: 31.5, fare: 85 },
  { name: "Hemayetpur", distance: 37.4, fare: 101 },
  { name: "Savar", distance: 43.8, fare: 118 },
  { name: "Nabinagar", distance: 52.6, fare: 142 },
  { name: "Palli Bidyut", distance: 54.5, fare: 147 },
  { name: "Baipail", distance: 56.7, fare: 153 },
  { name: "Sreepur (Ashulia)", distance: 59.4, fare: 160 },
  { name: "Jirani Bazar", distance: 62.2, fare: 168 },
  { name: "Nandan Park", distance: 66.9, fare: 181 },
  { name: "Chandra", distance: 69.3, fare: 187 },
];

function normalizeName(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

// GET: Verified routes OR Moumita preview
export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const action = request.nextUrl.searchParams.get("action");

    // Read-only Moumita route preview
    if (action === "moumita-preview") {
      const existingStops = await Stoppage.find({
        isActive: true,
        verificationStatus: "verified",
      }).select("_id name nameBn area location verificationStatus");

      const preview = moumitaStops.map((stop, index) => {
        const normalizedTarget = normalizeName(stop.name);

        const matches = existingStops.filter((existing) => {
          const nameMatch =
            normalizeName(existing.name) === normalizedTarget;

          const banglaNameMatch = existing.nameBn
            ? normalizeName(existing.nameBn) === normalizedTarget
            : false;

          return nameMatch || banglaNameMatch;
        });

        if (matches.length === 1) {
          const matched = matches[0];

          return {
            sequence: index + 1,
            name: stop.name,
            distanceFromStartKm: stop.distance,
            estimatedFare: stop.fare,
            matchStatus: "matched",
            matchedStoppage: {
              id: matched._id,
              name: matched.name,
              nameBn: matched.nameBn,
              area: matched.area,
              coordinates: matched.location?.coordinates,
              verificationStatus: matched.verificationStatus,
            },
          };
        }

        if (matches.length > 1) {
          return {
            sequence: index + 1,
            name: stop.name,
            distanceFromStartKm: stop.distance,
            estimatedFare: stop.fare,
            matchStatus: "ambiguous",
            possibleMatches: matches.map((matched) => ({
              id: matched._id,
              name: matched.name,
              area: matched.area,
              coordinates: matched.location?.coordinates,
            })),
          };
        }

        return {
          sequence: index + 1,
          name: stop.name,
          distanceFromStartKm: stop.distance,
          estimatedFare: stop.fare,
          matchStatus: "missing",
          matchedStoppage: null,
        };
      });

      const matchedCount = preview.filter(
        (stop) => stop.matchStatus === "matched"
      ).length;

      const missingCount = preview.filter(
        (stop) => stop.matchStatus === "missing"
      ).length;

      const ambiguousCount = preview.filter(
        (stop) => stop.matchStatus === "ambiguous"
      ).length;

      return NextResponse.json({
        success: true,
        message: "Moumita Bus route preview generated successfully.",
        route: {
          name: "Moumita Bus",
          routeCode: "MOUMITA-CHASARA-CHANDRA",
          operator: "Moumita Bus",
          start: "Narayanganj Chasara",
          destination: "Chandra",
          totalDistanceKm: 69.3,
          estimatedFare: 187,
          totalStoppages: preview.length,
        },
        summary: {
          total: preview.length,
          matched: matchedCount,
          missing: missingCount,
          ambiguous: ambiguousCount,
        },
        data: preview,
        note: "This is a read-only preview. No database records were created or modified. Distances and fares are approximate and require verification.",
      });
    }

    const includePending = request.nextUrl.searchParams.get("includePending") === "true";
    const adminResponse = includePending ? await requireAdmin(request) : null;
    if (adminResponse) return adminResponse;

    const routes = await Route.find({
      isActive: true,
      ...(includePending
        ? {}
        : { verificationStatus: "verified" }),
    })
      .populate("startPoint", "name nameBn area location")
      .populate("endPoint", "name nameBn area location")
      .populate("stoppages.stoppageId", "name nameBn area location")
      .sort({ createdAt: -1 });

    return NextResponse.json({
      success: true,
      count: routes.length,
      data: routes,
    });
  } catch (error) {
    console.error("GET Routes Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to retrieve routes",
      },
      { status: 500 }
    );
  }
}

// POST: Create a new route
export async function POST(request: NextRequest) {
  try {
    const unauthorized = await requireAdmin(request);
    if (unauthorized) return unauthorized;

    await connectDB();

    const body = await request.json();
    const validation = routeSchema.safeParse(body);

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

    const data = validation.data;

    // Validate MongoDB ObjectIds
    if (
      !mongoose.Types.ObjectId.isValid(data.startPoint) ||
      !mongoose.Types.ObjectId.isValid(data.endPoint) ||
      data.stoppages.some(
        (stop) => !mongoose.Types.ObjectId.isValid(stop.stoppageId)
      )
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid stoppage ID",
        },
        { status: 400 }
      );
    }

    // Validate unique stoppage IDs
    const stoppageIds = data.stoppages.map(
      (stop) => stop.stoppageId
    );

    const uniqueStopIds = [...new Set(stoppageIds)];

    if (uniqueStopIds.length !== stoppageIds.length) {
      return NextResponse.json(
        {
          success: false,
          message: "Duplicate stoppages are not allowed",
        },
        { status: 400 }
      );
    }

    // Validate unique sequence numbers
    const sequences = data.stoppages.map(
      (stop) => stop.sequence
    );

    if (new Set(sequences).size !== sequences.length) {
      return NextResponse.json(
        {
          success: false,
          message: "Duplicate sequence numbers are not allowed",
        },
        { status: 400 }
      );
    }

    // Sort stops by sequence
    const sortedStoppages = [...data.stoppages].sort(
      (a, b) => a.sequence - b.sequence
    );

    // Ensure start and end points match first and last stops
    if (
      sortedStoppages[0].stoppageId !== data.startPoint ||
      sortedStoppages[sortedStoppages.length - 1].stoppageId !== data.endPoint
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "First stoppage must be startPoint and last stoppage must be endPoint",
        },
        { status: 400 }
      );
    }

    // Validate referenced stoppages
    const existingStoppages = await Stoppage.find({
      _id: { $in: uniqueStopIds },
      isActive: true,
    }).select("_id");

    if (existingStoppages.length !== uniqueStopIds.length) {
      return NextResponse.json(
        {
          success: false,
          message:
            "One or more stoppages do not exist or are inactive",
        },
        { status: 400 }
      );
    }

    // Create route as pending
    const route = await Route.create({
      name: data.name,
      routeCode: data.routeCode.toUpperCase(),
      operator: data.operator,
      startPoint: data.startPoint,
      endPoint: data.endPoint,
      stoppages: sortedStoppages,
      totalDistanceKm: data.totalDistanceKm,
      estimatedDurationMinutes: data.estimatedDurationMinutes,
      source: data.source ?? "manual",
      verificationStatus: "pending",
      isActive: true,
    });

    return NextResponse.json(
      {
        success: true,
        message:
          "Route created successfully. Waiting for verification.",
        data: route,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST Route Error:", error);

    if (
      error instanceof mongoose.Error ||
      (error as { code?: number }).code === 11000
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Route creation failed. Check duplicate route code or data.",
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Failed to create route",
      },
      { status: 500 }
    );
  }
}
