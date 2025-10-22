import type { Context } from '../context';

export async function getSession(_: unknown, __: unknown, context: Context) {
  if (!context.user) throw new Error('Not authenticated');

  return {
    user: {
      id: context.user.id,
      email: context.user.email,
      isSuperAdmin: context.user.isSuperAdmin,
      mustChangePassword: context.user.passwordChangedAt
        ? (Date.now() - context.user.passwordChangedAt.getTime()) /
            (1000 * 60 * 60 * 24) >
          29
        : true,
      is2FAEnabled: Boolean(context.user.organizationMembers.length > 0),
      organizationMembers: context.user.organizationMembers,
    },
  };
}
