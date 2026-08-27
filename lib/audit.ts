import "server-only";
import { headers } from "next/headers";
import { prisma } from "@/lib/db";

interface AuditParams {
  userId?: string | null;
  action: string;
  entityType?: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
}

/** Record a security/business-relevant action. Never throws — auditing must
 * never break the primary operation it is logging. */
export async function logAudit({ userId, action, entityType, entityId, metadata }: AuditParams) {
  try {
    const h = await headers();
    const ip =
      h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || undefined;
    const userAgent = h.get("user-agent") || undefined;

    await prisma.auditLog.create({
      data: {
        userId: userId ?? undefined,
        action,
        entityType,
        entityId,
        ip,
        userAgent,
        metadata: metadata as never,
      },
    });
  } catch (err) {
    console.error("[audit] failed to write audit log", err);
  }
}
