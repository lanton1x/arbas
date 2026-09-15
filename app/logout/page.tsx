'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { logout } from '@/lib/auth/session';

export default function LogoutPage() {
  const router = useRouter();

  useEffect(() => {
    async function logoutAndRedirect() {
      try {
        const token = localStorage.getItem('token');
        if (token) {
          const result = await logout(token);
          if (result) {
            localStorage.removeItem('token');
            localStorage.removeItem('refreshToken');
            router.push('/login');
          } else {
            console.error('Logout failed: server returned false');
          }
        } else {
          router.push('/login');
        }
      } catch (err) {
        console.error('Logout error:', err);
      }
    }

    logoutAndRedirect();
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <span>Logging out...</span>
    </div>
  );
}
