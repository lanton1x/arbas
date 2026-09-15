import { eq } from 'drizzle-orm';
import { users as usersTable } from '@/lib/db/schema';
import { db } from '@/lib/db';
import { encrypt } from '@/lib/utils/crypto';
import { generateToken } from '@/lib/auth/token';
import type { Context } from '@/lib/graphql/types/contextTypes';
import { authenticator } from 'otplib';
import { enforcePasswordPolicy } from '@/lib/auth/enforcePasswordPolicy';

export async function enable2FA(
  _: unknown,
  { secret, totp }: { secret: string; totp: string },
  ctx: Context
) {
  if (!ctx.authPayload?.sub) {
    throw new Error('Not authenticated');
  }

  // Hydrate current user from DB
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, ctx.authPayload.sub))
    .limit(1);

  if (!user) {
    throw new Error('User not found');
  }

  // Verify TOTP code against provided secret
  const isValid = authenticator.verify({ token: totp, secret });
  if (!isValid) {
    throw new Error('Invalid TOTP code');
  }

  // Store encrypted secret and enable 2FA
  await db
    .update(usersTable)
    .set({ totpSecret: encrypt(secret), is2FAEnabled: true })
    .where(eq(usersTable.id, user.id));

  // Issue fresh tokens
  const token = await generateToken({
    sub: user.id,
    email: user.email,
    authState: 'AUTHENTICATED',
    isSuperAdmin: user.isSuperAdmin,
    durationSeconds: 3600,
    type: 'ACCESS',
    ver: 1,
  });
  const refreshToken = await generateToken({
    sub: user.id,
    email: user.email,
    authState: 'AUTHENTICATED', // or whatever state applies
    isSuperAdmin: user.isSuperAdmin,
    durationSeconds: 60 * 60 * 24 * 7, // 7 days
    type: 'REFRESH',
    ver: 1,
  });

  return {
    token,
    refreshToken,
    user: {
      id: user.id,
      email: user.email,
      isSuperAdmin: user.isSuperAdmin,
      is2FAEnabled: true,
      mustChangePassword: enforcePasswordPolicy(user.passwordChangedAt),
      organizationMembers: [], // hydrate if needed
    },
    requires2FA: false,
    requiresPasswordChange: false,
    otpauthUri: null,
  };
}
