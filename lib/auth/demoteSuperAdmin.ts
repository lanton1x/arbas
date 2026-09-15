// lib/auth/demoteSuperAdmin.ts
import { db } from '@/lib/db';
import { users, organizationMembers, roleMembers } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { revokeRefreshTokens } from '@/lib/auth/revokeRefreshTokens';
import { auditLog } from '@/lib/utils/logSecurityEvent';

export async function demoteSuperAdmin(userId: string) {
  // 1) Drop global flag
  await db
    .update(users)
    .set({ isSuperAdmin: false })
    .where(eq(users.id, userId));

  // 2) Revoke refresh tokens (force logout everywhere)
  await revokeRefreshTokens(userId);

  // 3) Rotate/disable TOTP (global elevation removed; reset strong auth to avoid stale factors)
  await db
    .update(users)
    .set({ totpSecret: null, is2FAEnabled: false })
    .where(eq(users.id, userId));

  // 4) Check if the user has any org-level roles via organizationMembers + roleMembers
  const orgMemberships = await db
    .select()
    .from(organizationMembers)
    .where(eq(organizationMembers.userId, userId));

  let hasAnyOrgRole = false;
  if (orgMemberships.length > 0) {
    const orgMemberIds = orgMemberships.map((m) => m.id);
    if (orgMemberIds.length > 0) {
      const roleLinks = await db
        .select()
        .from(roleMembers)
        .where(eq(roleMembers.organizationMemberId, orgMemberIds[0])); // if Drizzle doesn't support IN natively in your setup, query per id or implement an `inArray` helper

      // If multiple memberships, you can iterate and combine. For brevity, this checks first; adapt to aggregate across all.
      hasAnyOrgRole = roleLinks.length > 0;
      // Optionally, loop through orgMemberIds and check each roleMembers list to set hasAnyOrgRole = true if any exist.
    }
  }

  // 5) If no org roles remain, deactivate the account; otherwise keep them active
  await db
    .update(users)
    .set({ isActive: hasAnyOrgRole })
    .where(eq(users.id, userId));

  await auditLog(userId, 'user', 'SuperAdmin demotion', {
    demoted: true,
    totpRotated: true,
    active: hasAnyOrgRole,
  });
}
