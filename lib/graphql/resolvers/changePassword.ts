import { eq } from 'drizzle-orm';
import { users as usersTable } from '@/lib/db/schema';
import type { Context } from '@/lib/graphql/types/contextTypes';
import bcrypt from 'bcryptjs';
import { auditLog } from '@/lib/utils/logSecurityEvent';
import { generateToken } from '@/lib/auth/token';
import { validateCredentials } from '@/lib/auth/validateCredentials';

export const changePassword = async (
  _: unknown,
  {
    currentPassword,
    newPassword,
  }: { currentPassword: string; newPassword: string },
  ctx: Context
) => {
  if (!ctx.authPayload?.sub) {
    throw new Error('Not authenticated');
  }

  // Hydrate current user
  const [user] = await ctx.db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, ctx.authPayload.sub))
    .limit(1);

  if (!user) {
    throw new Error('Unauthorized');
  }

  // Verify current password
  const valid = await validateCredentials(currentPassword, user.passwordHash);
  if (!valid) {
    throw new Error('Invalid current password');
  }

  // Enforce new password policy directly
  if (!newPassword || newPassword.length < 8) {
    throw new Error('New password does not meet policy requirements');
  }

  // Hash new password
  const newHash = await bcrypt.hash(newPassword, 12);

  // Update user record
  const [updatedUser] = await ctx.db
    .update(usersTable)
    .set({
      passwordHash: newHash,
      mustChangePassword: false, // ✅ reset requirement after successful change
      passwordChangedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(usersTable.id, user.id))
    .returning();

  // Audit log
  await auditLog(user.id, 'user', 'password_changed', { email: user.email });

  // Transitional logic: if 2FA is enabled, token should reflect that
  let authState: 'AUTHENTICATED' | 'TWO_FACTOR_REQUIRED' = 'AUTHENTICATED';
  if (updatedUser.is2FAEnabled) {
    authState = 'TWO_FACTOR_REQUIRED';
  }

  // Issue fresh access token
  const token = await generateToken({
    sub: updatedUser.id,
    email: updatedUser.email,
    authState,
    isSuperAdmin: updatedUser.isSuperAdmin, // embed claim
    durationSeconds: 3600, // 1h expiry
    type: 'ACCESS',
    ver: 1,
  });

  // Issue fresh refresh token
  const refreshToken = await generateToken({
    sub: updatedUser.id,
    email: updatedUser.email,
    authState,
    isSuperAdmin: updatedUser.isSuperAdmin,
    durationSeconds: 60 * 60 * 24 * 7, // 7 days
    type: 'REFRESH',
    ver: 1,
  });

  return {
    token,
    refreshToken,
    user: {
      id: updatedUser.id,
      email: updatedUser.email,
      isSuperAdmin: updatedUser.isSuperAdmin,
      is2FAEnabled: updatedUser.is2FAEnabled,
      mustChangePassword: updatedUser.mustChangePassword,
    },
    requires2FA: updatedUser.is2FAEnabled,
    requiresPasswordChange: updatedUser.mustChangePassword,
  };
};
