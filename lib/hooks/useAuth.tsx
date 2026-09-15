import { useRouter } from 'next/navigation';
import { showToast } from '@/lib/utils/toastHelper';

export function useAuth() {
  const router = useRouter();

  async function loginUser(email: string, password: string) {
    try {
      const res = await fetch('/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `
            mutation Login($email: String!, $password: String!) {
              login(email: $email, password: $password) {
                token
                refreshToken
                user { id email isSuperAdmin is2FAEnabled mustChangePassword }
                requires2FA
                requiresPasswordChange
              }
            }
          `,
          variables: { email, password },
        }),
      });

      const data = await res.json();

      if (data.errors) {
        showToast('error', { description: data.errors[0].message });
        return null;
      }

      const payload = data.data.login;

      showToast('success', {
        title: 'Login successful',
        description: `Welcome back, ${payload.user.email}`,
      });

      // handle routing based on transitional states
      if (payload.requiresPasswordChange) {
        router.replace('/change-password');
      } else if (payload.requires2FA) {
        router.replace('/verify-2fa');
      } else {
        router.replace('/');
      }

      return payload;
    } catch (err: unknown) {
      showToast('error', {
        description: err instanceof Error ? err.message : 'Login failed',
      });
      throw err;
    }
  }

  async function logoutUser() {
    try {
      const res = await fetch('/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: `mutation { logout }` }),
      });

      const data = await res.json();

      if (data.errors) {
        showToast('error', { description: data.errors[0].message });
        return false;
      }

      showToast('success', { description: 'Logged out successfully' });
      router.replace('/login');
      return true;
    } catch (err: unknown) {
      showToast('error', {
        description: err instanceof Error ? err.message : 'Logout failed',
      });
      return false;
    }
  }

  async function changePassword(currentPassword: string, newPassword: string) {
    try {
      const res = await fetch('/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `
            mutation ChangePassword($currentPassword: String!, $newPassword: String!) {
              changePassword(currentPassword: $currentPassword, newPassword: $newPassword) {
                token
                refreshToken
                user { id email mustChangePassword }
                requiresPasswordChange
              }
            }
          `,
          variables: { currentPassword, newPassword },
        }),
      });

      const data = await res.json();

      if (data.errors) {
        showToast('error', { description: data.errors[0].message });
        return null;
      }

      showToast('success', { description: 'Password changed successfully' });
      router.replace('/');
      return data.data.changePassword;
    } catch (err: unknown) {
      showToast('error', {
        description: err instanceof Error ? err.message : 'Password change failed',
      });
      throw err;
    }
  }

  async function verify2FA(totp: string) {
    try {
      const res = await fetch('/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `
            mutation Verify2FA($totp: String!) {
              verify2FA(totp: $totp) {
                token
                refreshToken
                user { id email isSuperAdmin }
                requires2FA
              }
            }
          `,
          variables: { totp },
        }),
      });

      const data = await res.json();

      if (data.errors) {
        showToast('error', { description: data.errors[0].message });
        return null;
      }

      showToast('success', { description: 'Two-factor authentication verified' });
      router.replace('/');
      return data.data.verify2FA;
    } catch (err: unknown) {
      showToast('error', {
        description: err instanceof Error ? err.message : '2FA verification failed',
      });
      throw err;
    }
  }

  return {
    loginUser,
    logoutUser,
    changePassword,
    verify2FA,
  };
}
