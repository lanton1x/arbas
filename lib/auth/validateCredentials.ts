// lib/auth/validateCredentials.ts
import { db } from '@/lib/db';
import bcrypt from 'bcryptjs';
import type { DbUser } from '../graphql/types/userTypes';

export async function validateCredentials(
  email: string,
  password: string,
  marker?: string,
): Promise<{ user: DbUser | null; isValid: boolean }> {
  console.log(`validateCredentials ${marker ?? 'default'}] email:`, email);
  const user =
    (await db.query.users.findFirst({
      where: (u, { eq }) => eq(u.email, email),
    })) ?? null;

  if (!user) {
    console.warn('validateCredentials: User not found for email:', email);
    return { user: null, isValid: false };
  }
  // user found, now check password
  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    console.warn('validateCredentials: Invalid password for email:', email);
  }

  return { user, isValid };
}
