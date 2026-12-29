import mongoose, { Schema, type Model, type Document } from "mongoose";

export interface IOperator extends Document {
  name: string;
  code: string;
  phone?: string;
  email?: string;
  address?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IOperator>({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  code: { type: String, required: true, trim: true, uppercase: true, unique: true, maxlength: 30 },
  phone: { type: String, trim: true, maxlength: 30 },
  email: { type: String, trim: true, lowercase: true, maxlength: 160 },
  address: { type: String, trim: true, maxlength: 300 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

const Operator: Model<IOperator> = mongoose.models.Operator || mongoose.model<IOperator>("Operator", schema);
export default Operator;
