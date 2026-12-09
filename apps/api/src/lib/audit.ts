import { prisma } from './prisma.js';

export interface AuditEntry {
  actorId?: string | undefined;
  entityType: string;
  entityId: string;
  action: string;
  metadata?: Record<string, unknown> | undefined;
}

export async function recordAuditLog(entry: AuditEntry): Promise<void> {
  await prisma.auditLog.create({
    data: {
      ...(entry.actorId ? { actorId: entry.actorId } : {}),
      entityType: entry.entityType,
      entityId: entry.entityId,
      action: entry.action,
      ...(entry.metadata ? { metadata: JSON.stringify(entry.metadata) } : {}),
    },
  });
}
