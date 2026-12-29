import mongoose, { Schema, type Model, type Document } from "mongoose";

export interface IPayment extends Document {
  bookingId: mongoose.Types.ObjectId;
  transactionId: string;
  gateway: "sslcommerz" | "cash";
  amount: number;
  status: "initiated" | "validated" | "failed" | "cancelled" | "refunded";
  rawResponse?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IPayment>({
  bookingId: { type: Schema.Types.ObjectId, ref: "Booking", required: true, index: true },
  transactionId: { type: String, required: true, unique: true, index: true },
  gateway: { type: String, enum: ["sslcommerz", "cash"], required: true },
  amount: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ["initiated", "validated", "failed", "cancelled", "refunded"], required: true },
  rawResponse: { type: Schema.Types.Mixed, select: false },
}, { timestamps: true });
const Payment: Model<IPayment> = mongoose.models.Payment || mongoose.model<IPayment>("Payment", schema);
export default Payment;
