import { verifyToken } from './token';
import type { AuthTokenPayload } from '@/lib/graphql/types/authTypes';
import type { Context } from '@/lib/graphql/types/contextTypes';
import type { UserContextType } from '@/lib/graphql/types/userTypes';
import { db } from '@/lib/db';
import {
  roleMembers,
  rolePermissions,
  permissions,
  globalRoleMembers,
} from '@/lib/db/schema';
import { eq, inArray } from 'drizzle-orm';

export async function getAuthPayload(
  token: string | null,
): Promise<AuthTokenPayload | null> {
  if (!token) return null;
  return await verifyToken(token);
}

/**
 * Core qualification logic based on a hydrated user.
 * Used by login flow.
 */
export async function isQualifiedUserForConsole(
  user: UserContextType,
): Promise<boolean> {
  if (!user) return false;

  if (user.isSuperAdmin) return true;

  const perms = await getUserPermissionsForUser(user);

  const isSystemWide = perms.has('auditLogs:read:system');
  const isOrgAdmin = perms.has('organization:update:own');

  return isSystemWide || isOrgAdmin;
}

/**
 * Backwards‑compatible wrapper: still accepts Context.
 */
export async function isQualifiedForConsole(ctx: Context): Promise<boolean> {
  const user = ctx.user;
  if (!user) return false;
  return isQualifiedUserForConsole(user);
}

/**
 * Get all effective permissions for a hydrated user.
 */
export async function getUserPermissionsForUser(
  user: UserContextType,
): Promise<Set<string>> {
  if (!user) return new Set();
  if (user.isSuperAdmin) return new Set(['*']);

  const membershipIds = user.organizationMembers.map((m) => m.id);

  let roleIds: string[] = [];
  if (membershipIds.length > 0) {
    const roleMemberRows = await db
      .select()
      .from(roleMembers)
      .where(inArray(roleMembers.organizationMemberId, membershipIds));

    roleIds = Array.from(new Set(roleMemberRows.map((rm) => rm.roleId)));
  }

  const globalRoleRows = await db
    .select()
    .from(globalRoleMembers)
    .where(eq(globalRoleMembers.userId, user.id));

  const globalRoleIds = Array.from(
    new Set(globalRoleRows.map((gr) => gr.roleId)),
  );

  const allRoleIds = Array.from(new Set([...roleIds, ...globalRoleIds]));
  if (allRoleIds.length === 0) return new Set();

  const rolePermRows = await db
    .select()
    .from(rolePermissions)
    .where(inArray(rolePermissions.roleId, allRoleIds));

  const permIds = Array.from(
    new Set(rolePermRows.map((rp) => rp.permissionId)),
  );
  if (permIds.length === 0) return new Set();

  const permRows = await db
    .select()
    .from(permissions)
    .where(inArray(permissions.id, permIds));

  return new Set(permRows.map((p) => `${p.resource}:${p.action}:${p.scope}`));
}

/**
 * Backwards‑compatible: still accepts Context.
 */
export async function getUserPermissions(ctx: Context): Promise<Set<string>> {
  const user = ctx.user;
  if (!user) return new Set();
  return getUserPermissionsForUser(user);
}

export async function hasPermission(
  ctx: Context,
  resource: string,
  action: string,
  scope: string,
): Promise<boolean> {
  const user = ctx.user;
  if (!user) return false;
  if (user.isSuperAdmin) return true;

  const perms = await getUserPermissionsForUser(user);
  return perms.has(`${resource}:${action}:${scope}`);
}

export async function authorize(
  ctx: Context,
  resource: string,
  action: string,
  scope: string,
): Promise<void> {
  const ok = await hasPermission(ctx, resource, action, scope);
  if (!ok) {
    throw new Error(
      `Forbidden: missing permission ${resource}:${action}:${scope}`,
    );
  }
}
