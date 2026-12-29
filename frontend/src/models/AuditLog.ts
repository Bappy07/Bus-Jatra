import mongoose, { Schema, type Model, type Document } from "mongoose";

export interface IAuditLog extends Document {
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId?: string;
  meta?: Record<string, unknown>;
  createdAt: Date;
}

const schema = new Schema<IAuditLog>({
  actorEmail: { type: String, required: true, lowercase: true, trim: true },
  actorRole: { type: String, required: true },
  action: { type: String, required: true },
  entityType: { type: String, required: true },
  entityId: { type: String },
  meta: { type: Schema.Types.Mixed },
}, { timestamps: { createdAt: true, updatedAt: false } });
schema.index({ createdAt: -1 });
const AuditLog: Model<IAuditLog> = mongoose.models.AuditLog || mongoose.model<IAuditLog>("AuditLog", schema);
export default AuditLog;
