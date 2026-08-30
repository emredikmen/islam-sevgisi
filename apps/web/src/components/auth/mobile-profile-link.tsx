'use client';

import Link from 'next/link';
import { UserRound } from 'lucide-react';
import { useOptionalAuth } from '@/auth/auth-provider';

export function MobileProfileLink({ activePath = '' }: { activePath?: string }) {
  const auth = useOptionalAuth();
  const profile = auth?.applicationUser?.profile;
  const href = profile
    ? `/profile/${encodeURIComponent(profile.username)}`
    : auth?.applicationUser?.userType === 'REGISTERED'
      ? '/onboarding'
      : '/login?returnTo=%2F';

  const active = activePath === '/login' || activePath === '/register' || activePath === '/onboarding' || activePath.startsWith('/profile/');
  return <Link href={href} aria-current={active ? 'page' : undefined}><UserRound size={20} aria-hidden="true" /><span>{profile ? 'Profil' : 'Giriş'}</span></Link>;
}
