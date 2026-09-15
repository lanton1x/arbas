import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';
import { issueLoginPendingToken } from '@/lib/auth/tokenIssuer';
import type { AuthTokenPayload } from '@/lib/graphql/types/authTypes';

const TOKEN_COOKIE = 'token';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip static/public assets and Next.js internals
  const PUBLIC_FILE = /\.(.*)$/;
  if (
    PUBLIC_FILE.test(pathname) ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon.ico') ||
    pathname.startsWith('/robots.txt') ||
    pathname.startsWith('/manifest.json') ||
    pathname.startsWith('/sitemap.xml') ||
    pathname.startsWith('/images') ||
    pathname.startsWith('/fonts')
  ) {
    return NextResponse.next();
  }

  // ✅ Allow GraphQL endpoint ONLY in development (for GraphiQL + testing)
  if (
    process.env.NODE_ENV === 'development' &&
    pathname.startsWith('/api/graphql')
  ) {
    return NextResponse.next();
  }

  // Extract token from Authorization header or cookie
  const authHeader = request.headers.get('authorization');
  let token: string | null = null;
  if (authHeader?.startsWith('Bearer ')) {
    token = authHeader.slice('Bearer '.length);
  } else {
    token = request.cookies.get(TOKEN_COOKIE)?.value ?? null;
  }

  // No token → issue LOGIN_PENDING instead of rejecting
  if (!token) {
    const prelogin = await issueLoginPendingToken();
    const res = NextResponse.next();
    res.cookies.set(TOKEN_COOKIE, prelogin, {
      httpOnly: true,
      path: '/',
      sameSite: 'lax',
    });
    return res;
  }

  // Verify token signature
  let payload: AuthTokenPayload;
  try {
    const { payload: verified } = await jwtVerify(
      token,
      new TextEncoder().encode(process.env.JWT_SECRET!),
    );
    payload = verified as unknown as AuthTokenPayload;
  } catch (err) {
    console.error('JWT verification failed:', err);
    const prelogin = await issueLoginPendingToken();
    const loginUrl = new URL('/login', request.url);
    const res = NextResponse.redirect(loginUrl);
    res.cookies.set(TOKEN_COOKIE, prelogin, {
      httpOnly: true,
      path: '/',
      sameSite: 'lax',
    });
    return res;
  }

  // Transitional gating
  if (payload.authState === 'LOGIN_PENDING') {
    if (pathname.includes('/login')) return NextResponse.next();
    return NextResponse.redirect(new URL('/login', request.url));
  }

  if (payload.authState === 'AUTHENTICATED') {
    return NextResponse.next();
  }

  // Fallback → redirect to login
  return NextResponse.redirect(new URL('/login', request.url));
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
