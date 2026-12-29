
import mongoose, { Schema, Model } from "mongoose";

export interface IStoppage {
  name: string;
  nameBn?: string;
  area?: string;

  location: {
    type: "Point";
    coordinates: [number, number];
  };

  source: "osm" | "manual" | "operator";
  verificationStatus: "pending" | "verified" | "rejected";

  isActive: boolean;
  verifiedAt?: Date;
  verifiedBy?: mongoose.Types.ObjectId;

  createdAt: Date;
  updatedAt: Date;
}

const StoppageSchema = new Schema<IStoppage>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    nameBn: {
      type: String,
      trim: true,
    },

    area: {
      type: String,
      trim: true,
    },

    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
        required: true,
      },
      coordinates: {
        type: [Number],
        required: true,
        validate: {
          validator: (value: number[]) =>
            value.length === 2 &&
            value[0] >= -180 &&
            value[0] <= 180 &&
            value[1] >= -90 &&
            value[1] <= 90,
          message: "Coordinates must be [longitude, latitude].",
        },
      },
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

StoppageSchema.index({ location: "2dsphere" });
StoppageSchema.index({ name: 1 });
StoppageSchema.index({ verificationStatus: 1, isActive: 1 });

const Stoppage: Model<IStoppage> =
  (mongoose.models.Stoppage as Model<IStoppage>) ||
  mongoose.model<IStoppage>("Stoppage", StoppageSchema);

export default Stoppage;
