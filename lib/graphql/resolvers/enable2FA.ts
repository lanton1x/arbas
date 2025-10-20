import { eq } from 'drizzle-orm';
import { users } from '@/lib/db/schema';
import { db } from '@/lib/db';
import { encrypt } from '@/lib/utils/crypto';
import {
  generateToken,
  generateRefreshToken,
  formatAuthCookies,
} from '@/lib/auth/token';
import type { Context } from '../context';
import { authenticator } from 'otplib';
import { enforcePasswordPolicy } from '@/lib/auth/enforcePasswordPolicy';

export async function enable2FA(
  _: unknown,
  { secret, totp }: { secret: string; totp: string },
  context: Context
) {
  const userId = context.user?.id;
  if (!userId) throw new Error('Not authenticated');

  const [user] = await db.select().from(users).where(eq(users.id, userId));

  if (!user) throw new Error('User not found');

  const isValid = authenticator.verify({ token: totp, secret });
  if (!isValid) throw new Error('Invalid TOTP code');

  await db
    .update(users)
    .set({ totpSecret: encrypt(secret), is2FAEnabled: true })
    .where(eq(users.id, userId));

  const token = generateToken(userId);
  const refreshToken = generateRefreshToken(userId);

  if (context.res) {
    context.res.setHeader('Set-Cookie', formatAuthCookies(token, refreshToken));
  }

  return {
    token,
    refreshToken,
    user: {
      email: user.email,
      isSuperAdmin: user.isSuperAdmin,
      is2FAEnabled: true,
      mustChangePassword: enforcePasswordPolicy(user.passwordChangedAt),
    },
  };
}
