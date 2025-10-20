import bcrypt from 'bcryptjs';
import { users } from '@/lib/db/schema';
import { db } from '@/lib/db';
import {
  generateToken,
  generateRefreshToken,
  formatAuthCookies,
} from '@/lib/auth/token';
import type { Context } from '../context';

export async function register(
  _: unknown,
  { email, password }: { email: string; password: string },
  context: Context
) {
  const hashedPassword = await bcrypt.hash(password, 12);

  const [user] = await db
    .insert(users)
    .values({ email, passwordHash: hashedPassword })
    .returning();

  const token = generateToken(user.id);
  const refreshToken = generateRefreshToken(user.id);

  if (context.res) {
    context.res.setHeader('Set-Cookie', formatAuthCookies(token, refreshToken));
  }

  return { token, refreshToken, user };
}
