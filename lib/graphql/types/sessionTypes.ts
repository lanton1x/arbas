export type AccessibleOrganization = {
  id: string;
  name: string;
};

export type SessionUser = {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  isSuperAdmin: boolean;
  is2FAEnabled: boolean;
  mustChangePassword: boolean;
  accessibleOrganizations: AccessibleOrganization[];
};

export type Session = {
  status: 'AUTHENTICATED' | 'UNAUTHENTICATED' | 'EXPIRED';
  authState:
    | 'AUTHENTICATED'
    | 'PASSWORD_CHANGE_REQUIRED'
    | 'TWO_FACTOR_REQUIRED';
  user: SessionUser | null;
};

export type SessionResult = {
  session: Session | null;
  loading: boolean;
};

/**
 * Matches the GraphQL AuthPayload returned by login/refreshToken mutations.
 */
export type AuthResponse = {
  token: string | null;
  refreshToken: string | null;
  requires2FA: boolean;
  requiresPasswordChange: boolean;
  user: SessionUser;
};
