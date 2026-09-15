import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { issueAccessToken, issueRefreshToken } from '@/lib/auth/tokens';
import { setAuthCookies } from '@/lib/auth/cookies';

export async function POST(request: NextRequest) {
  try {
    const refreshToken = request.cookies.get('refreshToken')?.value;
    if (!refreshToken) {
      return NextResponse.json(
        { error: 'Missing refresh token' },
        { status: 401 },
      );
    }

    const { payload } = await jwtVerify(
      refreshToken,
      new TextEncoder().encode(process.env.JWT_SECRET!),
    );

    // Validate required fields
    if (!payload.sub || typeof payload.sub !== 'string') {
      return NextResponse.json(
        { error: 'Invalid refresh token: missing subject' },
        { status: 401 },
      );
    }

    if (typeof payload.isSuperAdmin !== 'boolean') {
      return NextResponse.json(
        { error: 'Invalid refresh token: missing privilege flag' },
        { status: 401 },
      );
    }

    if (
      payload.authState !== 'AUTHENTICATED' &&
      payload.authState !== 'PASSWORD_CHANGE_REQUIRED' &&
      payload.authState !== 'TWO_FACTOR_REQUIRED'
    ) {
      return NextResponse.json(
        { error: 'Invalid refresh token: invalid authState' },
        { status: 401 },
      );
    }

    // Optional field: email
    const email = typeof payload.email === 'string' ? payload.email : undefined;

    // Now TypeScript knows everything is safe
    const newAccessToken = await issueAccessToken({
      sub: payload.sub,
      email,
      authState: payload.authState,
      isSuperAdmin: payload.isSuperAdmin,
    });

    const newRefreshToken = await issueRefreshToken({
      sub: payload.sub,
      email,
      authState: payload.authState,
      isSuperAdmin: payload.isSuperAdmin,
    });

    const response = NextResponse.json({ success: true });
    setAuthCookies(response, {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    });

    return response;
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Invalid refresh token' },
      { status: 401 },
    );
  }
}
