import { eq } from 'drizzle-orm';
import { users } from '@/lib/db/schema';
import { db } from '@/lib/db';
import { decrypt } from '@/lib/utils/crypto';
import {
  generateToken,
  formatAuthCookies,
  generateRefreshToken,
} from '@/lib/auth/token';
import type { Context } from '../context';
import { authenticator } from 'otplib';

export async function verify2FA(
  _: unknown,
  { totp }: { totp: string },
  context: Context
) {
  const userId = context.user?.id;
  if (!userId) throw new Error('Not authenticated');

  const [user] = await db.select().from(users).where(eq(users.id, userId));

  if (!user || !user.totpSecret) throw new Error('2FA not set up');

  const decryptedSecret = decrypt(user.totpSecret);
  const isValid = authenticator.verify({
    token: totp,
    secret: decryptedSecret,
  });

  if (!isValid) throw new Error('Invalid TOTP code');

  const token = generateToken(userId);
  const refreshToken = generateRefreshToken(userId);

  if (context.res) {
    context.res.setHeader('Set-Cookie', formatAuthCookies(token, refreshToken));
  }

  return { token, refreshToken, user };
}
