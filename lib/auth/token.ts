// lib/auth/token.ts
import { JWTPayload, SignJWT, jwtVerify } from 'jose';
import { JWTExpired } from 'jose/errors';
import { fetchSecret, fetchRefreshSecret } from './validateSecret';
import type { AuthState, AuthTokenPayload, TokenType } from '@/lib/graphql/types/authTypes';

/**
 * TokenOptions mirrors the frozen AuthTokenPayload contract:
 * - Required: sub, authState, type, durationSeconds, ver, isSuperAdmin
 * - Optional: email, roles, permissions, orgId, scope, accessibleOrganizations
 */
export interface TokenOptions {
  // --- Required ---
  sub: string;
  authState: AuthState;
  type: TokenType;
  durationSeconds: number;
  ver: number;
  isSuperAdmin: boolean;

  // --- Optional enrichment ---
  email?: string;
  roles?: string[];
  permissions?: string[];
  orgId?: string;
  scope?: string[];
  accessibleOrganizations?: { id: string; name: string }[];
}

export async function generateToken(opts: TokenOptions): Promise<string> {
  const now = Math.floor(Date.now() / 1000);

  // Required claims
  const payload: AuthTokenPayload = {
    sub: opts.sub,
    authState: opts.authState,
    type: opts.type,
    ver: opts.ver,
    isSuperAdmin: opts.isSuperAdmin,
    iat: now,
    exp: now + opts.durationSeconds,
  };

  // Optional claims (only included if provided)
  if (opts.email) payload.email = opts.email;
  if (opts.roles) payload.roles = opts.roles;
  if (opts.permissions) payload.permissions = opts.permissions;
  if (opts.orgId) payload.orgId = opts.orgId;
  if (opts.scope) payload.scope = opts.scope;
  if (opts.accessibleOrganizations)
    payload.accessibleOrganizations = opts.accessibleOrganizations;

  const signer = opts.type === 'REFRESH' ? fetchRefreshSecret : fetchSecret;

  const jwt = await new SignJWT(payload as unknown as JWTPayload)
    .setProtectedHeader({ alg: 'HS256' })
    .sign(signer);

  if (!jwt || typeof jwt !== 'string') {
    throw new Error('Token generation failed');
  }

  return jwt;
}

export async function verifyToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, fetchSecret);

    if (!payload.sub) throw new Error('Token payload missing subject');

    return {
      sub: payload.sub as string,
      email: payload.email as string | undefined,
      authState: payload.authState as AuthState,
      isSuperAdmin: (payload.isSuperAdmin as boolean) ?? false,
      roles: payload.roles as string[] | undefined,
      permissions: payload.permissions as string[] | undefined,
      orgId: payload.orgId as string | undefined,
      scope: payload.scope as string[] | undefined,
      accessibleOrganizations: payload.accessibleOrganizations as
        | { id: string; name: string }[]
        | undefined,
      type: payload.type as TokenType,
      iat: payload.iat as number,
      exp: payload.exp as number,
      ver: payload.ver as number,
    };
  } catch (err) {
    if (err instanceof JWTExpired) return null;
    return null;
  }
}

export async function verifyRefreshToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, fetchRefreshSecret);

    if (!payload.sub) throw new Error('Refresh token payload missing subject');
    if (payload.type !== 'REFRESH')
      throw new Error('Invalid refresh token type');

    return {
      sub: payload.sub as string,
      isSuperAdmin: (payload.isSuperAdmin as boolean) ?? false,
    };
  } catch (err) {
    if (err instanceof JWTExpired) return null;
    return null;
  }
}
