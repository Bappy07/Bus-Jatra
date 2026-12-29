import connectDB from "@/lib/mongodb";
import AuditLog from "@/models/AuditLog";

export async function audit(
  actorEmail: string,
  action: string,
  entityType: string,
  entityId?: string,
  meta?: Record<string, unknown>
) {
  try {
    await connectDB();
    await AuditLog.create({ actorEmail: actorEmail.toLowerCase(), actorRole: "admin", action, entityType, entityId, meta });
  } catch (error) {
    console.error("Audit log error:", error instanceof Error ? error.message : "unknown");
  }
}
