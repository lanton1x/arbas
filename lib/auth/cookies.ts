// lib/auth/cookies.ts
import { NextResponse } from 'next/server';

export function setAuthCookies(
  res: NextResponse,
  tokens: { accessToken: string; refreshToken?: string | null },
) {
  res.cookies.set('token', tokens.accessToken, {
    httpOnly: true,
    path: '/',
    sameSite: 'lax',
  });

  if (tokens.refreshToken) {
    res.cookies.set('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      path: '/',
      sameSite: 'lax',
    });
  }
}

export function clearAuthCookies(res: NextResponse) {
  res.cookies.set('token', '', { httpOnly: true, path: '/', maxAge: 0 });
  res.cookies.set('refreshToken', '', { httpOnly: true, path: '/', maxAge: 0 });
}
