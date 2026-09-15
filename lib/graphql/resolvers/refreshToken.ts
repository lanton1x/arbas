import { verifyRefreshToken, generateToken } from '@/lib/auth/token';
import type { Context } from '@/lib/graphql/types/contextTypes';
import type { AuthResolverResponse } from '@/lib/graphql/types/authTypes';
import { users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export async function refreshToken(
  _: unknown,
  args: { refreshToken: string },
  ctx: Context
): Promise<AuthResolverResponse> {
  // Verify the refresh token
  const verified = await verifyRefreshToken(args.refreshToken);
  if (!verified) {
    throw new Error('Invalid or expired refresh token');
  }

  // Load user from DB
  const [user] = await ctx.db
    .select()
    .from(users)
    .where(eq(users.id, verified.sub));
  if (!user) {
    throw new Error('User not found');
  }

  // Issue new access token
  const accessToken = await generateToken({
    sub: user.id,
    email: user.email,
    authState: 'AUTHENTICATED',
    isSuperAdmin: user.isSuperAdmin, // embed claim
    durationSeconds: 3600, // 1h expiry
    type: 'ACCESS',
    ver: 1,
  });

  // Issue new refresh token
  const newRefreshToken = await generateToken({
    sub: user.id,
    email: user.email,
    authState: 'AUTHENTICATED',
    isSuperAdmin: user.isSuperAdmin,
    durationSeconds: 60 * 60 * 24 * 7, // 7 days
    type: 'REFRESH',
    ver: 1,
  });

  return {
    token: accessToken,
    refreshToken: newRefreshToken,
    user: {
      id: user.id,
      email: user.email,
      isSuperAdmin: user.isSuperAdmin,
      is2FAEnabled: user.is2FAEnabled,
      mustChangePassword: user.mustChangePassword,
      accessibleOrganizations: [], // hydrate if needed
    },
    requires2FA: user.is2FAEnabled,
    requiresPasswordChange: user.mustChangePassword,
  };
}
