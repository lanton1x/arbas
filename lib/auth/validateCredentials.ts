import { eq } from 'drizzle-orm';
import { users } from '@/lib/db/schema';
import { db } from '@/lib/db';
import bcrypt from 'bcryptjs';

export async function validateCredentials(email: string, password: string) {
  const [user] = await db.select().from(users).where(eq(users.email, email));

  if (!user) {
    throw new Error('Invalid email or password');
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    throw new Error('Invalid email or password');
  }

  return user;
}
