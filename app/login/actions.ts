'use server';

import { createDb } from '@/lib/db';
import { schema, users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { encrypt } from '@/lib/utils/crypto';
import { TOTP, Secret } from 'otpauth';
import { auditLog } from '@/lib/utils/logSecurityEvent';

export async function saveTOTPSecret(
  email: string
): Promise<{ totpUri: string }> {
  const db = createDb({ connectionString: process.env.DATABASE_URL!, schema });

  const user = await db.query.users.findFirst({
    where: eq(users.email, email),
  });
  if (!user) throw new Error('User not found.');

  const totp = new TOTP({
    issuer: 'RBAS',
    label: email,
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret: new Secret(),
  });

  const secretBase32 = totp.secret.base32;
  const totpUri = totp.toString();

  const encryptedSecret = encrypt(secretBase32);

  await db
    .update(users)
    .set({ totpSecret: encryptedSecret })
    .where(eq(users.id, user.id));

  await auditLog(user.id, 'user', '2FA secret generated', { email });

  return { totpUri };
}
