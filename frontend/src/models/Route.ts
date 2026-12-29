
import mongoose, { Schema, Document, Model } from "mongoose";

export interface IRoute extends Document {
  name: string;
  routeCode: string;
  operator?: string;

  startPoint: mongoose.Types.ObjectId;
  endPoint: mongoose.Types.ObjectId;

  stoppages: {
    stoppageId: mongoose.Types.ObjectId;
    sequence: number;
    distanceFromStartKm?: number;
    estimatedFare?: number;
  }[];

  totalDistanceKm: number;
  estimatedDurationMinutes?: number;

  source: "osm" | "manual" | "operator";
  verificationStatus: "pending" | "verified" | "rejected";

  isActive: boolean;
  verifiedAt?: Date;
  verifiedBy?: mongoose.Types.ObjectId;

  createdAt: Date;
  updatedAt: Date;
}

const RouteSchema = new Schema<IRoute>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    routeCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },

    operator: {
      type: String,
      trim: true,
    },

    startPoint: {
      type: Schema.Types.ObjectId,
      ref: "Stoppage",
      required: true,
    },

    endPoint: {
      type: Schema.Types.ObjectId,
      ref: "Stoppage",
      required: true,
    },

    stoppages: [
      {
        stoppageId: {
          type: Schema.Types.ObjectId,
          ref: "Stoppage",
          required: true,
        },

        sequence: {
          type: Number,
          required: true,
          min: 1,
        },

        distanceFromStartKm: {
          type: Number,
          min: 0,
        },

        estimatedFare: {
          type: Number,
          min: 0,
        },
      },
    ],

    totalDistanceKm: {
      type: Number,
      required: true,
      min: 0,
    },

    estimatedDurationMinutes: {
      type: Number,
      min: 1,
    },

    source: {
      type: String,
      enum: ["osm", "manual", "operator"],
      default: "manual",
      required: true,
    },

    verificationStatus: {
      type: String,
      enum: ["pending", "verified", "rejected"],
      default: "pending",
      required: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    verifiedAt: Date,

    verifiedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

RouteSchema.index({ startPoint: 1, endPoint: 1 });
RouteSchema.index({ verificationStatus: 1, isActive: 1 });

const Route: Model<IRoute> =
  mongoose.models.Route ||
  mongoose.model<IRoute>("Route", RouteSchema);

export default Route;
