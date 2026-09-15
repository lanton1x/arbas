// lib/auth/promoteSuperAdmin.ts
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { auditLog } from '@/lib/utils/logSecurityEvent';

/**
 * Promote an existing user to SuperAdmin.
 * - Sets isSuperAdmin=true and ensures account is active.
 * - Keeps any existing org-level roles and permissions intact.
 * - Audit logs the promotion event.
 */
export async function promoteToSuperAdmin(userId: string) {
  await db
    .update(users)
    .set({ isSuperAdmin: true, isActive: true })
    .where(eq(users.id, userId));

  await auditLog(userId, 'user', 'SuperAdmin promotion', {
    promoted: true,
    active: true,
  });
}
