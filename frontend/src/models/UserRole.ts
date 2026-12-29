import mongoose, { Schema, type Model, type Document } from "mongoose";

export interface IUserRole extends Document {
  email: string;
  userId?: string;
  role: "admin" | "counter" | "passenger";
  name?: string;
  phone?: string;
  counterId?: string;
  isActive: boolean;
  createdBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IUserRole>({
  email: { type: String, required: true, lowercase: true, trim: true, unique: true, index: true },
  userId: { type: String, index: true },
  role: { type: String, enum: ["admin", "counter", "passenger"], required: true },
  name: { type: String, trim: true, maxlength: 120 },
  phone: { type: String, trim: true, maxlength: 30 },
  counterId: { type: String, trim: true, maxlength: 60 },
  isActive: { type: Boolean, default: true },
  createdBy: { type: String, trim: true },
}, { timestamps: true });

const UserRole: Model<IUserRole> = mongoose.models.UserRole || mongoose.model<IUserRole>("UserRole", schema);
export default UserRole;
