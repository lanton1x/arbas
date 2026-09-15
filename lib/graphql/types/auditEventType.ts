export type AuditEvent = {
  id: string;
  entityId: string;
  entityType: string; // e.g. "user", "org", "system"
  eventType: string; // e.g. "create_indexes", "login", "password_change"
  timestamp: string; // ISO date string
  ip?: string; // optional, may not always be present
  metadata?: Record<string, unknown>; // optional structured details
};
