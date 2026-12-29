import mongoose, { Schema, type Model, type Document } from "mongoose";

export interface ISystemSetting extends Document {
  key: string;
  value: string;
  description?: string;
  updatedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<ISystemSetting>({
  key: { type: String, required: true, unique: true, trim: true, lowercase: true, index: true },
  value: { type: String, required: true, maxlength: 500 },
  description: { type: String, maxlength: 300 },
  updatedBy: { type: String, lowercase: true },
}, { timestamps: true });

const SystemSetting: Model<ISystemSetting> = mongoose.models.SystemSetting || mongoose.model<ISystemSetting>("SystemSetting", schema);
export default SystemSetting;
