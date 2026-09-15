import bcrypt from 'bcryptjs';
import { users as usersTable } from '@/lib/db/schema';
import { db } from '@/lib/db';
import { generateToken } from '@/lib/auth/token';
import type { AuthResolverResponse } from '@/lib/graphql/types/authTypes';

export async function register(
  _: unknown,
  { email, password }: { email: string; password: string }
): Promise<AuthResolverResponse> {
  const hashedPassword = await bcrypt.hash(password, 12);

  const [user] = await db
    .insert(usersTable)
    .values({ email, passwordHash: hashedPassword })
    .returning();

  const token = await generateToken({
    sub: user.id,
    email: user.email,
    authState: 'AUTHENTICATED',
    isSuperAdmin: user.isSuperAdmin,
    durationSeconds: 3600,
    type: 'ACCESS',
    ver: 1,
  });

  const refreshToken = await generateToken({
    sub: user.id,
    email: user.email,
    authState: 'AUTHENTICATED', // or whatever state applies
    isSuperAdmin: user.isSuperAdmin,
    durationSeconds: 60 * 60 * 24 * 7, // 7 days
    type: 'REFRESH',
    ver: 1,
  });

  return {
    token,
    refreshToken,
    requires2FA: false,
    requiresPasswordChange: user.mustChangePassword,
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName ?? undefined,
      lastName: user.lastName ?? undefined,
      isSuperAdmin: user.isSuperAdmin,
      is2FAEnabled: user.is2FAEnabled,
      mustChangePassword: user.mustChangePassword,
      accessibleOrganizations: [], // new user  starts with none
    },
  };
}
