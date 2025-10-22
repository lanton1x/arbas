'use client';

import { useEffect, useState } from 'react';
import { GraphQLClient } from 'graphql-request';

const graphqlHost =
  process.env.NEXT_PUBLIC_GRAPHQL_HOST || 'http://localhost:3002';
const graphqlClient = new GraphQLClient(`${graphqlHost}/api/graphql`, {
  credentials: 'include',
});

type SessionResponse = {
  getSession: {
    user: {
      id: string;
      email: string;
      isSuperAdmin: boolean;
      mustChangePassword: boolean;
      is2FAEnabled: boolean;
      organizationMembers: unknown[]; // refine if needed
    };
  };
};

export function useSession() {
  const [user, setUser] = useState<
    SessionResponse['getSession']['user'] | null
  >(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSession = async () => {
      try {
        const query = `query { getSession { user { id email isSuperAdmin mustChangePassword is2FAEnabled } } }`;
        const data: SessionResponse = await graphqlClient.request(query);
        setUser(data.getSession.user);
      } catch (error) {
        console.error('Session fetch failed:', error);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    fetchSession();
  }, []);

  return { user, loading };
}
