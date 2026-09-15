import {
  organizations as organizationsTable,
  users as usersTable,
  organizationMembers as orgMembersTable,
} from '@/lib/db/schema';
import type { Context } from '@/lib/graphql/types/contextTypes';
import { eq } from 'drizzle-orm';

export const organization = async (
  _: unknown,
  { id }: { id: string },
  ctx: Context
) => {
  if (!ctx.authPayload?.sub) {
    throw new Error('Not authenticated');
  }

  // Hydrate current user
  const [currentUser] = await ctx.db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, ctx.authPayload.sub))
    .limit(1);

  if (!currentUser) {
    throw new Error('Unauthorized');
  }

  // Authorization: SuperAdmin OR org.adminId === currentUser.id
  const [org] = await ctx.db
    .select()
    .from(organizationsTable)
    .where(eq(organizationsTable.id, id))
    .limit(1);

  if (!org) {
    throw new Error('Organization not found');
  }

  if (!currentUser.isSuperAdmin && org.adminId !== currentUser.id) {
    throw new Error('Unauthorized');
  }

  // Hydrate memberships with roles
  const memberships = await ctx.db.query.organizationMembers.findMany({
    where: eq(orgMembersTable.organizationId, org.id),
    with: {
      user: true,
      roleMembers: { with: { role: true } },
    },
  });

  return {
    ...org,
    members: memberships.map((m) => ({
      id: m.id,
      joinedAt: m.joinedAt,
      user: m.user,
      organization: org,
      roles: m.roleMembers.map((rm) => rm.role),
    })),
  };
};

export const organizations = async (_: unknown, __: unknown, ctx: Context) => {
  if (!ctx.authPayload?.sub) {
    throw new Error('Not authenticated');
  }

  // Hydrate current user
  const [currentUser] = await ctx.db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, ctx.authPayload.sub))
    .limit(1);

  if (!currentUser) {
    throw new Error('Unauthorized');
  }

  // SuperAdmin: return all orgs
  if (currentUser.isSuperAdmin) {
    return ctx.db.select().from(organizationsTable);
  }

  // Org Admin: return orgs where adminId = currentUser.id
  const orgs = await ctx.db
    .select()
    .from(organizationsTable)
    .where(eq(organizationsTable.adminId, currentUser.id));

  return orgs;
};
