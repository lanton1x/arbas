import type { Context } from '@/lib/graphql/types/contextTypes';
import { users as usersTable } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export const me = async (_: unknown, __: unknown, ctx: Context) => {
  if (!ctx.authPayload?.sub) {
    throw new Error('Not authenticated');
  }

  // Hydrate current user from DB
  const [user] = await ctx.db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, ctx.authPayload.sub))
    .limit(1);

  if (!user) {
    throw new Error('User not found');
  }

  return {
    id: user.id,
    email: user.email,
    isSuperAdmin: user.isSuperAdmin,
    is2FAEnabled: user.is2FAEnabled,
    mustChangePassword: user.mustChangePassword,
    organizationMembers: [], // hydrate if needed
  };
};
