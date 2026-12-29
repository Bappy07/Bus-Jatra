import mongoose, { Schema, type Model, type Document } from "mongoose";

export interface IBusSeat {
  label: string;
  row: number;
  column: number;
  type: "standard" | "premium" | "disabled";
}

export interface IBus extends Document {
  operatorId: mongoose.Types.ObjectId;
  registrationNumber: string;
  name: string;
  capacity: number;
  seatLayout: IBusSeat[];
  amenities: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const seatSchema = new Schema<IBusSeat>({
  label: { type: String, required: true, trim: true },
  row: { type: Number, required: true, min: 1 },
  column: { type: Number, required: true, min: 1 },
  type: { type: String, enum: ["standard", "premium", "disabled"], default: "standard" },
}, { _id: false });

const schema = new Schema<IBus>({
  operatorId: { type: Schema.Types.ObjectId, ref: "Operator", required: true, index: true },
  registrationNumber: { type: String, required: true, uppercase: true, trim: true, unique: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  capacity: { type: Number, required: true, min: 1, max: 100 },
  seatLayout: { type: [seatSchema], required: true, validate: (v: IBusSeat[]) => v.length > 0 },
  amenities: { type: [String], default: [] },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

const Bus: Model<IBus> = mongoose.models.Bus || mongoose.model<IBus>("Bus", schema);
export default Bus;
