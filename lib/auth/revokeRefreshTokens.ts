import { auditLog } from '../utils/logSecurityEvent';
import { serialize } from 'cookie';

export async function revokeRefreshTokens(
  userId: string,
  res?: Response
): Promise<void> {
  console.log(`🔒 revokeRefreshTokens called for userId: ${userId}`);
  await auditLog(userId, 'user', 'Refresh tokens revocation', {
    revoked: true,
  });

  if (res) {
    // Clear auth cookies
    res.headers.append(
      'Set-Cookie',
      serialize('token', '', {
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 0,
      })
    );
    res.headers.append(
      'Set-Cookie',
      serialize('refreshToken', '', {
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 0,
      })
    );
    res.headers.append(
      'Set-Cookie',
      serialize('mustChangePassword', '', {
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 0,
      })
    );
  }
}
