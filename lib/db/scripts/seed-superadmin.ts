import 'dotenv/config';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import type { DbUser } from '@/lib/graphql/types/userTypes';
import { createEncryptedTotpSecret } from '@/lib/auth/manageTotp';

export async function seedSuperAdmin(
  email: string = process.env.SUPERADMIN_EMAIL!,
  password: string = process.env.SUPERADMIN_PASSWORD!
): Promise<{ user: DbUser; isValid: boolean }> {
  if (!email || !password) {
    throw new Error('SuperAdmin credentials not set in .env');
  }

  const [existingUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  let user: DbUser;
  if (!existingUser) {
    const passwordHash = await bcrypt.hash(password, 10);
    const inserted = await db
      .insert(users)
      .values({
        email,
        passwordHash,
        isActive: true,
        isSuperAdmin: true,
        mustChangePassword: true,
        is2FAEnabled: true,
        totpSecret: createEncryptedTotpSecret(),
      })
      .returning();

    user = inserted[0];
    console.info(
      '✅ SuperAdmin user seeded with enforced 2FA and password reset:',
      email
    );
  } else {
    user = existingUser;
    console.info('ℹ️ SuperAdmin user already exists:', email);
  }

  return { user, isValid: true };
}
