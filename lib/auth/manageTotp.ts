import { authenticator } from 'otplib';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { encrypt, decrypt } from '@/lib/utils/crypto'; // your existing AES-GCM utility

// Generate a raw TOTP secret
export function generateTotpSecret(): string {
  return authenticator.generateSecret(); // or crypto.randomBytes(32).toString('hex')
}

// Encrypt a new TOTP secret for storage
export function createEncryptedTotpSecret(): string {
  const raw = generateTotpSecret();
  return encrypt(raw);
}

// Decrypt an encrypted TOTP secret for validation / QR provisioning
export function getRawTotpSecret(encrypted: string): string {
  return decrypt(encrypted);
}

// Verify a TOTP code for a given user
export async function verifyTotp(
  email: string,
  totpCode: string
): Promise<boolean> {
  const [user] = await db.select().from(users).where(eq(users.email, email));

  if (!user || !user.totpSecret) {
    throw new Error('TOTP verification failed: user or secret not found');
  }

  const rawSecret = getRawTotpSecret(user.totpSecret);
  const isValid = authenticator.check(totpCode, rawSecret);

  if (!isValid) {
    throw new Error('Invalid TOTP code');
  }

  return true;
}

// Rotate a user’s TOTP secret
export async function rotateTotpSecret(userId: string): Promise<string> {
  const newRawSecret = generateTotpSecret();
  const encryptedSecret = encrypt(newRawSecret);

  await db
    .update(users)
    .set({ totpSecret: encryptedSecret })
    .where(eq(users.id, userId));

  return newRawSecret; // return raw secret for QR provisioning
}

// Build otpauth:// URI for QR code provisioning
export function buildOtpAuthUri(
  email: string,
  rawSecret: string,
  issuer = 'RBAS'
): string {
  return authenticator.keyuri(email, issuer, rawSecret);
}
