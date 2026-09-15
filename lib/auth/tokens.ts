// lib/auth/tokens.ts
import { generateToken } from '@/lib/auth/token';
import type { AuthState } from '@/lib/graphql/types/authTypes';

type TokenPayloadForIssuance = {
  sub: string;
  email?: string;
  authState: AuthState;
  isSuperAdmin: boolean; // <-- REQUIRED here
};

export async function issueAccessToken(payload: TokenPayloadForIssuance) {
  return generateToken({
    ...payload,
    type: 'ACCESS',
    durationSeconds: 3600,
    ver: 1,
  });
}

export async function issueRefreshToken(payload: TokenPayloadForIssuance) {
  return generateToken({
    ...payload,
    type: 'REFRESH',
    durationSeconds: 60 * 60 * 24 * 7,
    ver: 1,
  });
}
