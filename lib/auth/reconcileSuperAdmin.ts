// lib/auth/reconcileSuperAdmin.ts
import { db } from '@/lib/db';
import {
  users,
  organizationMembers,
  roleMembers,
  globalRoleMembers,
} from '@/lib/db/schema';
import { eq, inArray } from 'drizzle-orm';
import bcrypt from 'bcryptjs';

export async function reconcileSuperAdminFromEnv() {
  const envEmail = process.env.SUPERADMIN_EMAIL;
  const envPassword = process.env.SUPERADMIN_PASSWORD;

  if (!envEmail || !envPassword) {
    throw new Error(
      'Missing SUPERADMIN_EMAIL or SUPERADMIN_PASSWORD in environment',
    );
  }

  return await db.transaction(async (tx) => {
    // 1) Load current SuperAdmin (if any)
    const current =
      (await tx.query.users.findFirst({
        where: (u, { eq }) => eq(u.isSuperAdmin, true),
      })) ?? null;

    // 2) If current matches env email → no-op
    if (current && current.email === envEmail) {
      return {
        success: true,
        message: 'SuperAdmin already matches environment',
      };
    }

    // 3) Find or create the target user
    let target =
      (await tx.query.users.findFirst({
        where: (u, { eq }) => eq(u.email, envEmail),
      })) ?? null;

    if (!target) {
      const passwordHash = await bcrypt.hash(envPassword, 12);

      const inserted = await tx
        .insert(users)
        .values({
          email: envEmail,
          passwordHash,
          isActive: true,
          isSuperAdmin: false,
          mustChangePassword: false,
        })
        .returning();

      target = inserted[0];
    }

    // 4) Demote current SuperAdmin (if any)
    if (current) {
      await tx
        .update(users)
        .set({ isSuperAdmin: false })
        .where(eq(users.id, current.id));
    }

    // 5) Promote target user
    await tx
      .update(users)
      .set({ isSuperAdmin: true, isActive: true })
      .where(eq(users.id, target.id));

    // 6) Optional: deactivate old SuperAdmin if they have no other assignments
    if (current) {
      const memberships = await tx
        .select()
        .from(organizationMembers)
        .where(eq(organizationMembers.userId, current.id));

      const membershipIds = memberships.map((m) => m.id);

      let hasOrgRoles = false;
      if (membershipIds.length > 0) {
        const orgRoleLinks = await tx
          .select()
          .from(roleMembers)
          .where(inArray(roleMembers.organizationMemberId, membershipIds));

        hasOrgRoles = orgRoleLinks.length > 0;
      }

      const globalRoleLinks = await tx
        .select()
        .from(globalRoleMembers)
        .where(eq(globalRoleMembers.userId, current.id));

      const hasGlobalRoles = globalRoleLinks.length > 0;

      const hasAnyAssignments =
        memberships.length > 0 || hasOrgRoles || hasGlobalRoles;

      if (!hasAnyAssignments) {
        await tx
          .update(users)
          .set({ isActive: false })
          .where(eq(users.id, current.id));
      }
    }

    return {
      success: true,
      message: 'SuperAdmin successfully reconciled with environment',
      newSuperAdmin: target.email,
      oldSuperAdmin: current?.email ?? null,
    };
  });
}
