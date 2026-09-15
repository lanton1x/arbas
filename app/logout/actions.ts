'use server';

export async function logoutUser() {
  try {
    const token = localStorage.getItem('token');
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_GRAPHQL_HOST || 'http://localhost:3000'}/api/graphql`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({
          query: `mutation { logout }`,
        }),
      }
    );

    const result = await response.json();

    if (!result?.data?.logout) {
      throw new Error('Logout failed');
    }

    // ✅ Clear client-side storage
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');

    return true;
  } catch (err) {
    console.error('Logout error:', err);
    throw new Error('Logout failed');
  }
}
