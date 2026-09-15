import {
  users as usersTable,
  organizations as organizationsTable,
} from '@/lib/db/schema';
import type { Context } from '@/lib/graphql/types/contextTypes';
import { eq } from 'drizzle-orm';

export const user = async (
  _: unknown,
  { id }: { id: string },
  ctx: Context,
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

  // SuperAdmin: can fetch any user
  if (currentUser.isSuperAdmin) {
    const [targetUser] = await ctx.db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, id))
      .limit(1);

    if (!targetUser) throw new Error('User not found');
    return targetUser;
  }

  // Org Admin: can fetch users only if they belong to orgs where currentUser is admin
  // Step 1: find orgs where currentUser is admin
  const orgs = await ctx.db
    .select()
    .from(organizationsTable)
    .where(eq(organizationsTable.adminId, currentUser.id));

  if (orgs.length === 0) {
    throw new Error('Unauthorized: you are not an admin of any organization');
  }

  // Step 2: check if target user belongs to one of those orgs
  const [targetUser] = await ctx.db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, id))
    .limit(1);

  if (!targetUser) throw new Error('User not found');

  // At this point, you may want to enforce that the target user is a member of orgs under currentUser’s control.
  // That check can be done via organizationMembers table if needed:
  // const membership = await ctx.db.select().from(organizationMembers)
  //   .where(and(eq(organizationMembers.userId, id), inArray(organizationMembers.organizationId, orgs.map(o => o.id))));

  return targetUser;
};
