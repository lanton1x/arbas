import { NextRequest, NextResponse } from 'next/server';
import { performLoginFlow } from '@/lib/auth/loginFlow';
import { setAuthCookies } from '@/lib/auth/cookies';

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    const result = await performLoginFlow(email, password);

    // Prepare response body (minimal, no tokens)
    const response = NextResponse.json({
      user: result.user,
      requires2FA: result.requires2FA,
      requiresPasswordChange: result.requiresPasswordChange,
    });

    // Set HttpOnly cookies
    setAuthCookies(response, {
      accessToken: result.token,
      refreshToken: result.refreshToken,
    });

    return response;
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Login failed' },
      { status: 401 },
    );
  }
}
