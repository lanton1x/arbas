'use server';

import { createDb } from '@/lib/db';
import { schema } from '@/lib/db/schema';
import { users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { TOTP, Secret } from 'otpauth';
import { encrypt } from '@/lib/utils/crypto';

export async function saveTOTPSecret(
  email: string
): Promise<{ totpUri: string }> {
  const db = createDb({
    connectionString: process.env.DATABASE_URL!,
    schema,
  });
  try {
    const user = await db.query.users.findFirst({
      where: eq(users.email, email),
    });

    if (!user) {
      throw new Error('User not found.');
    }

    const totp = new TOTP({
      issuer: 'ARBAS',
      label: 'arbas.org',
      algorithm: 'SHA1',
      digits: 6,
      period: 30,
      secret: new Secret(),
    });

    const secret = totp.secret.base32;
    const totpUri = totp.toString();

    console.log('Generated TOTP URI:', totpUri);
    console.log('Generated TOTP Secret:', secret);

    const encryptedSecret = encrypt(secret);
    console.log('Encrypted TOTP Secret:', encryptedSecret);

    // Save the TOTP secret to the user's record in the database

    await db
      .update(users)
      .set({ totpSecret: encryptedSecret, is2FAEnabled: true })
      .where(eq(users.id, user.id));

    return { totpUri };
  } catch (error) {
    console.error('Error saving TOTP secret:', error);
    throw new Error('Failed to save TOTP secret.');
  }
}
