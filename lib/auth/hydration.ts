import { db as defaultDb } from '@/lib/db';
import {
  organizations,
  organizationMembers,
  roleMembers,
  roles,
} from '@/lib/db/schema';
import { eq, inArray } from 'drizzle-orm';

import type { DbUser, UserContextType } from '@/lib/graphql/types/userTypes';
import type {
  Organization,
  OrganizationMemberWithRoles,
  Role,
} from '@/lib/graphql/types/organizationTypes';

/**
 * Hydrate a DbUser into a UserContextType:
 * - memberships
 * - organizations
 * - roles per membership
 * - accessibleOrganizations
 * SuperAdmin is handled via dbUser.isSuperAdmin, not via roles.
 */
export async function hydrateUserContext(
  db: typeof defaultDb,
  dbUser: DbUser,
): Promise<UserContextType> {
  // 1. Load memberships for this user
  const memberships = await db
    .select()
    .from(organizationMembers)
    .where(eq(organizationMembers.userId, dbUser.id));

  if (memberships.length === 0) {
    // SuperAdmin with no orgs, or user not yet assigned
    return {
      id: dbUser.id,
      email: dbUser.email,
      isSuperAdmin: dbUser.isSuperAdmin,
      is2FAEnabled: dbUser.is2FAEnabled,
      passwordChangedAt: dbUser.passwordChangedAt,
      mustChangePassword: !dbUser.passwordChangedAt,
      organizationMembers: [],
      accessibleOrganizations: [],
    };
  }

  // Filter out any memberships with null organizationId defensively
  const validMemberships = memberships.filter((m) => m.organizationId !== null);

  const organizationIds = validMemberships
    .map((m) => m.organizationId)
    .filter((id): id is string => id !== null);

  const membershipIds = validMemberships
    .map((m) => m.id)
    .filter((id): id is string => id !== null);

  // 2. Load organizations
  const orgRows = organizationIds.length
    ? await db
        .select()
        .from(organizations)
        .where(inArray(organizations.id, organizationIds))
    : [];

  const orgById = new Map<string, Organization>(
    orgRows.map((o) => [o.id, o as Organization]),
  );

  // 3. Load roleMembers for these memberships
  const roleMemberRows = membershipIds.length
    ? await db
        .select()
        .from(roleMembers)
        .where(inArray(roleMembers.organizationMemberId, membershipIds))
    : [];

  const roleIds = Array.from(new Set(roleMemberRows.map((rm) => rm.roleId)));

  // 4. Load roles (org-scoped only)
  const roleRows = roleIds.length
    ? await db.select().from(roles).where(inArray(roles.id, roleIds))
    : [];

  const roleById = new Map<string, Role>(
    roleRows.map((r) => [r.id, r as Role]),
  );

  // 5. Group roles by membership
  const rolesByMembershipId = new Map<string, Role[]>();
  for (const rm of roleMemberRows) {
    if (!rm.organizationMemberId) continue;
    const role = roleById.get(rm.roleId);
    if (!role) continue;
    const list = rolesByMembershipId.get(rm.organizationMemberId) ?? [];
    list.push(role);
    rolesByMembershipId.set(rm.organizationMemberId, list);
  }

  // 6. Build OrganizationMemberWithRoles[]
  const organizationMembersWithRoles: OrganizationMemberWithRoles[] =
    validMemberships
      .map((m) => {
        const org = orgById.get(m.organizationId!);
        if (!org) return null;

        const rolesForMembership = rolesByMembershipId.get(m.id) ?? [];

        return {
          id: m.id,
          userId: m.userId,
          organizationId: m.organizationId!,
          joinedAt: m.joinedAt,
          isActive: m.isActive,
          organization: org,
          roles: rolesForMembership,
        };
      })
      .filter((m): m is OrganizationMemberWithRoles => m !== null);

  // 7. Compute accessibleOrganizations
  const accessibleOrganizations: Organization[] = organizationMembersWithRoles
    .filter((m) => m.isActive)
    .map((m) => m.organization);

  // 8. Compute mustChangePassword
  const mustChangePassword = !dbUser.passwordChangedAt;

  // 9. Build final UserContextType
  return {
    id: dbUser.id,
    email: dbUser.email,
    isSuperAdmin: dbUser.isSuperAdmin,
    is2FAEnabled: dbUser.is2FAEnabled,
    passwordChangedAt: dbUser.passwordChangedAt,
    mustChangePassword,
    organizationMembers: organizationMembersWithRoles,
    accessibleOrganizations,
  };
}
