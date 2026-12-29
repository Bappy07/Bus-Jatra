import mongoose, { Schema, type Model, type Document } from "mongoose";

export interface IRefund extends Document {
  bookingId: mongoose.Types.ObjectId;
  reference: string;
  amount: number;
  reason: string;
  status: "pending" | "processed" | "rejected";
  requestedBy: string;
  processedBy?: string;
  processedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IRefund>({
  bookingId: { type: Schema.Types.ObjectId, ref: "Booking", required: true, index: true },
  reference: { type: String, required: true, uppercase: true, index: true },
  amount: { type: Number, required: true, min: 0 },
  reason: { type: String, required: true, maxlength: 300 },
  status: { type: String, enum: ["pending", "processed", "rejected"], default: "pending", index: true },
  requestedBy: { type: String, required: true, lowercase: true },
  processedBy: { type: String, lowercase: true },
  processedAt: Date,
}, { timestamps: true });

schema.index({ bookingId: 1, status: 1 });
const Refund: Model<IRefund> = mongoose.models.Refund || mongoose.model<IRefund>("Refund", schema);
export default Refund;
