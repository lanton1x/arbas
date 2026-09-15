// lib/auth/session.ts
export async function fetchSession(token: string) {
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_GRAPHQL_HOST || 'http://localhost:3000'}/api/graphql`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        query: `
          query {
            getSession {
              status
              authState
              user {
                id
                email
                isSuperAdmin
                is2FAEnabled
                mustChangePassword
              }
            }
          }
        `,
      }),
    }
  );

  const { data } = await response.json();
  return data?.getSession;
}

export async function logout(token: string) {
  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_GRAPHQL_HOST || 'http://localhost:3000'}/api/graphql`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          query: `mutation { logout }`,
        }),
      }
    );

    const { data } = await response.json();
    return data?.logout; // boolean
  } catch (err) {
    console.error('Server logout error:', err);
    throw new Error('Logout failed');
  }
}
