import { authenticator } from 'otplib';
import { eq } from 'drizzle-orm';
import { db } from '../db';
import { users } from '../db/schema';

export async function verifyTotp(email: string, totpCode: string) {
  const [user] = await db.select().from(users).where(eq(users.email, email));

  if (!user || !user.totpSecret) {
    throw new Error('TOTP verification failed: user or secret not found');
  }

  const isValid = authenticator.check(totpCode, user.totpSecret);
  if (!isValid) {
    throw new Error('Invalid TOTP code');
  }

  return true;
}
