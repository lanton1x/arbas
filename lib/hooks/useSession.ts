'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { safeGetSession } from '@/lib/session/safeGetSession';
import type { SessionResult } from '@/lib/graphql/types/sessionTypes';

export function useSession(): SessionResult {
  const router = useRouter();
  const pathname = usePathname();
  const [sessionResult, setSessionResult] = useState<SessionResult>({
    session: null,
    loading: true,
  });

  useEffect(() => {
    let mounted = true;

    async function fetchSession() {
      const result = await safeGetSession();
      if (mounted) {
        setSessionResult(result);
      }
    }

    fetchSession();

    return () => {
      mounted = false;
    };
  }, []);

  // Transitional gating logic
  useEffect(() => {
    const { session, loading } = sessionResult;
    if (loading || !session) return;

    const user = session.user;
    const mustChange = Boolean(user?.mustChangePassword);
    const needs2FA =
      Boolean(user?.is2FAEnabled) &&
      session.authState === 'TWO_FACTOR_REQUIRED';

    if (session.status === 'UNAUTHENTICATED' && pathname !== '/login') {
      router.replace('/login');
      return;
    }
    if (mustChange && pathname !== '/change-password') {
      router.replace('/change-password');
      return;
    }
    if (needs2FA && pathname !== '/verify-2fa') {
      router.replace('/verify-2fa');
      return;
    }
    // Otherwise, stay on current page
  }, [sessionResult, pathname, router]);

  return sessionResult;
}
