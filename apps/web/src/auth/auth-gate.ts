'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from './auth-provider';

export function useRegisteredAction(returnTo = '/'): (action: () => void | Promise<void>) => Promise<boolean> {
  const auth = useAuth();
  const router = useRouter();
  return async (action) => {
    if (auth.isRegistered) { await action(); return true; }
    if (auth.applicationUser?.status === 'SUSPENDED' || auth.applicationUser?.status === 'DELETED') return false;
    router.push(`/register?returnTo=${encodeURIComponent(returnTo)}`);
    return false;
  };
}
