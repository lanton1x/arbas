import { generateToken } from '@/lib/auth/token';

export async function issueLoginPendingToken() {
  return await generateToken({
    sub: 'anonymous',
    authState: 'LOGIN_PENDING',
    scope: ['login_only'],
    type: 'ACCESS',
    durationSeconds: 600, // 10 min expiry
    ver: 1,
    isSuperAdmin: false,
  });
}
