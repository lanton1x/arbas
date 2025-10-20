import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET!;
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET!;

export function generateToken(userId: string): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '15m' });
}

export function generateRefreshToken(userId: string): string {
  return jwt.sign({ userId }, JWT_REFRESH_SECRET, { expiresIn: '7d' });
}

export function formatAuthCookies(
  token: string,
  refreshToken: string
): string[] {
  return [
    `token=${token}; HttpOnly; Secure; SameSite=Strict; Path=/`,
    `refreshToken=${refreshToken}; HttpOnly; Secure; SameSite=Strict; Path=/`,
  ];
}

export function clearAuthCookies(): string[] {
  const expired = 'Expires=Thu, 01 Jan 1970 00:00:00 GMT';
  return [
    `token=; HttpOnly; Secure; SameSite=Strict; Path=/; ${expired}`,
    `refreshToken=; HttpOnly; Secure; SameSite=Strict; Path=/; ${expired}`,
  ];
}
