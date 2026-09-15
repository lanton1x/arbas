import type { SessionUser } from './sessionTypes';

/**
 * Authentication states drive what operations are allowed.
 * - LOGIN_PENDING: token issued before or during transitional flows (pre-login, password change, 2FA).
 * - AUTHENTICATED: full session token with roles/permissions/org access.
 */
export type AuthState =
  | 'LOGIN_PENDING'
  | 'AUTHENTICATED'
  | 'PASSWORD_CHANGE_REQUIRED'
  | 'TWO_FACTOR_REQUIRED';

/**
 * Token types distinguish access vs refresh.
 */
export type TokenType = 'ACCESS' | 'REFRESH';

/**
 * JWT payload structure. Minimal for SuperAdmin/Admin (accessibleOrganizations),
 * extended for org members (roles, permissions, orgId, scope).
 */
export interface AuthTokenPayload {
  sub: string; // userId or "anonymous" for pre-login
  email?: string; // optional convenience
  authState: AuthState; // LOGIN_PENDING or AUTHENTICATED
  isSuperAdmin?: boolean; // for SuperAdmin users
  accessibleOrganizations?: { id: string; name: string }[]; // for SuperAdmin/Admin
  roles?: string[]; // for org members
  permissions?: string[]; // for org members
  orgId?: string; // tenant scope
  scope?: string[]; // optional service contract scopes
  type?: TokenType; // ACCESS (default) or REFRESH
  iat: number; // issued at
  exp: number; // expiration
  ver: number; // token schema version
}

/**
 * Standard resolver response for login/refresh/changePassword/verify2FA.
 */
export type AuthResolverResponse = {
  token: string;
  refreshToken?: string | null;
  user: SessionUser;
  requires2FA: boolean;
  requiresPasswordChange: boolean;
  otpauthUri?: string | null;
};
