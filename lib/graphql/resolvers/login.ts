import { validateCredentials } from '@/lib/auth/validateCredentials';
import { enforcePasswordPolicy } from '@/lib/auth/enforcePasswordPolicy';
import { generateToken, generateRefreshToken } from '@/lib/auth/token';

export async function login(
  _: unknown,
  args: { email: string; password: string }
) {
  const user = await validateCredentials(args.email, args.password);

  const mustChangePassword = enforcePasswordPolicy(user.passwordChangedAt);
  const is2FAEnabled = Boolean(user.totpSecret && user.is2FAEnabled);

  const token = generateToken(user.id); // or however you issue tokens
  const refreshToken = generateRefreshToken(user.id);

  return {
    token,
    refreshToken,
    user: {
      email: user.email,
      isSuperadmin: user.isSuperAdmin,
      is2FAEnabled,
      mustChangePassword,
    },
  };
}
