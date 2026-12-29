import mongoose, { Schema, type Model, type Document } from "mongoose";

export interface ITrip extends Document {
  routeId: mongoose.Types.ObjectId;
  busId: mongoose.Types.ObjectId;
  operatorId: mongoose.Types.ObjectId;
  departureAt: Date;
  arrivalAt: Date;
  fare: number;
  currency: "BDT";
  status: "scheduled" | "boarding" | "departed" | "completed" | "cancelled";
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<ITrip>({
  routeId: { type: Schema.Types.ObjectId, ref: "Route", required: true, index: true },
  busId: { type: Schema.Types.ObjectId, ref: "Bus", required: true, index: true },
  operatorId: { type: Schema.Types.ObjectId, ref: "Operator", required: true, index: true },
  departureAt: { type: Date, required: true, index: true },
  arrivalAt: { type: Date, required: true },
  fare: { type: Number, required: true, min: 0 },
  currency: { type: String, enum: ["BDT"], default: "BDT" },
  status: { type: String, enum: ["scheduled", "boarding", "departed", "completed", "cancelled"], default: "scheduled" },
  isActive: { type: Boolean, default: true, index: true },
}, { timestamps: true });

schema.index({ routeId: 1, departureAt: 1, isActive: 1 });
schema.index({ busId: 1, departureAt: 1, arrivalAt: 1 });

const Trip: Model<ITrip> = mongoose.models.Trip || mongoose.model<ITrip>("Trip", schema);
export default Trip;
