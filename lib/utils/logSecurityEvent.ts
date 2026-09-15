import { db } from '../db';
import { securityEvents } from '../db/schema';

export type EntityType =
  | 'user'
  | 'organization'
  | 'system'
  | 'application'
  | 'other';

export async function auditLog(
  entityId: string,
  entityType: EntityType,
  eventType: string,
  metadata: Record<string, unknown>
) {
  try {
    await logSecurityEvent(entityId, entityType, eventType, metadata);
  } catch (err) {
    console.error('Audit log failed:', err);
  }
}

export async function logSecurityEvent(
  entityId: string,
  entityType: EntityType,
  eventType: string,
  metadata: Record<string, unknown>
) {
  await db.insert(securityEvents).values({
    entityId,
    entityType,
    eventType,
    timestamp: new Date(),
    ip: 'system', // or context.ip
    metadata,
  });
}
