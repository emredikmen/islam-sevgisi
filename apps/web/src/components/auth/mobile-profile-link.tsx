'use client';

import Link from 'next/link';
import { UserRound } from 'lucide-react';
import { useOptionalAuth } from '@/auth/auth-provider';

export function MobileProfileLink() {
  const auth = useOptionalAuth();
  const profile = auth?.applicationUser?.profile;
  const href = profile
    ? `/profile/${encodeURIComponent(profile.username)}`
    : auth?.applicationUser?.userType === 'REGISTERED'
      ? '/onboarding'
      : '/login?returnTo=%2F';

  return <Link href={href}><UserRound size={20} /><span>{profile ? 'Profil' : 'Giriş'}</span></Link>;
}
