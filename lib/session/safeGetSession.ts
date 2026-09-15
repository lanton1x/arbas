import { AuthResponse, SessionResult } from '@/lib/graphql/types/sessionTypes';
import { GraphQLClient } from 'graphql-request';

/**
 * Safely retrieves the current session by validating/refreshing tokens.
 * Uses header-only Bearer tokens (no cookies).
 */
export async function safeGetSession(): Promise<SessionResult> {
  try {
    const token =
      typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const storedRefreshToken =
      typeof window !== 'undefined'
        ? localStorage.getItem('refreshToken')
        : null;

    if (!token) {
      return {
        session: {
          status: 'UNAUTHENTICATED',
          authState: 'AUTHENTICATED',
          user: null,
        },
        loading: false,
      };
    }

    const graphqlHost =
      process.env.NEXT_PUBLIC_GRAPHQL_HOST || 'http://localhost:3000';
    const client = new GraphQLClient(`${graphqlHost}/api/graphql`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    // Attempt to refresh session if needed
    const query = `
      mutation RefreshToken($refreshToken: String!) {
        refreshToken(refreshToken: $refreshToken) {
          token
          refreshToken
          requires2FA
          requiresPasswordChange
          user {
            id
            email
            isSuperAdmin
            is2FAEnabled
            mustChangePassword
            firstName
            lastName
            accessibleOrganizations { 
              id 
              name
            }
          }
        }
      }
    `;

    const data: { refreshToken: AuthResponse } = await client.request(query, {
      refreshToken: storedRefreshToken,
    });

    const refreshed = data.refreshToken;

    if (refreshed?.token && refreshed?.refreshToken) {
      if (typeof window !== 'undefined') {
        localStorage.setItem('token', refreshed.token);
        localStorage.setItem('refreshToken', refreshed.refreshToken);
      }

      return {
        session: {
          status: 'AUTHENTICATED',
          authState: refreshed.requiresPasswordChange
            ? 'PASSWORD_CHANGE_REQUIRED'
            : refreshed.requires2FA
              ? 'TWO_FACTOR_REQUIRED'
              : 'AUTHENTICATED',
          user: refreshed.user,
        },
        loading: false,
      };
    }

    return {
      session: {
        status: 'UNAUTHENTICATED',
        authState: 'AUTHENTICATED',
        user: null,
      },
      loading: false,
    };
  } catch (err) {
    console.error('safeGetSession error:', err);
    return {
      session: {
        status: 'EXPIRED',
        authState: 'AUTHENTICATED',
        user: null,
      },
      loading: false,
    };
  }
}
