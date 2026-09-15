'use client';

import type { ReactNode } from 'react';
import { useSession } from '@/lib/hooks/useSession';

interface RequireAuthProps {
  children: ReactNode;
}

export default function RequireAuth({ children }: RequireAuthProps) {
  const { session, loading } = useSession();

  if (loading) return <div>Loading session…</div>;
  if (!session) return null; // redirect already handled in useSession

  return <>{children}</>;
}
