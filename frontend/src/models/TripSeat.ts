import mongoose, { Schema, type Model, type Document } from "mongoose";

export interface ITripSeat extends Document {
  tripId: mongoose.Types.ObjectId;
  seatLabel: string;
  status: "available" | "held" | "sold";
  bookingId?: mongoose.Types.ObjectId;
  holdToken?: string;
  holdExpiresAt?: Date;
}

const schema = new Schema<ITripSeat>({
  tripId: { type: Schema.Types.ObjectId, ref: "Trip", required: true },
  seatLabel: { type: String, required: true, trim: true },
  status: { type: String, enum: ["available", "held", "sold"], default: "available", index: true },
  bookingId: { type: Schema.Types.ObjectId, ref: "Booking" },
  holdToken: { type: String, select: false },
  holdExpiresAt: { type: Date, index: true },
});
schema.index({ tripId: 1, seatLabel: 1 }, { unique: true });
const TripSeat: Model<ITripSeat> = mongoose.models.TripSeat || mongoose.model<ITripSeat>("TripSeat", schema);
export default TripSeat;
