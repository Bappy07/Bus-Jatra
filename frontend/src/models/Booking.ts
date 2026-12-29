import mongoose, { Schema, type Model, type Document } from "mongoose";

export interface IBooking extends Document {
  reference: string;
  userId?: string;
  tripId: mongoose.Types.ObjectId;
  seats: string[];
  passenger: { name: string; phone: string; email?: string; nationalId?: string };
  amount: number;
  paymentMethod: "online" | "cash";
  paymentStatus: "unpaid" | "pending" | "paid" | "failed" | "refunded";
  status: "pending" | "confirmed" | "cancelled" | "expired";
  ticketNumber: string;
  verificationCode: string;
  counterId?: string;
  soldBy?: string;
  refundAmount?: number;
  cancelledAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IBooking>({
  reference: { type: String, required: true, unique: true, index: true },
  userId: { type: String, index: true },
  tripId: { type: Schema.Types.ObjectId, ref: "Trip", required: true, index: true },
  seats: { type: [String], required: true, validate: (v: string[]) => v.length > 0 && v.length <= 8 },
  passenger: {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    email: { type: String, trim: true, lowercase: true, maxlength: 160 },
    nationalId: { type: String, trim: true, maxlength: 40 },
  },
  amount: { type: Number, required: true, min: 0 },
  paymentMethod: { type: String, enum: ["online", "cash"], required: true },
  paymentStatus: { type: String, enum: ["unpaid", "pending", "paid", "failed", "refunded"], default: "unpaid" },
  status: { type: String, enum: ["pending", "confirmed", "cancelled", "expired"], default: "pending" },
  ticketNumber: { type: String, required: true, unique: true, index: true },
  verificationCode: { type: String, required: true, select: false },
  counterId: { type: String, trim: true, index: true },
  soldBy: { type: String, lowercase: true, trim: true, index: true },
  refundAmount: { type: Number, min: 0 },
  cancelledAt: Date,
}, { timestamps: true });
schema.index({ tripId: 1, seats: 1 });
const Booking: Model<IBooking> = mongoose.models.Booking || mongoose.model<IBooking>("Booking", schema);
export default Booking;
