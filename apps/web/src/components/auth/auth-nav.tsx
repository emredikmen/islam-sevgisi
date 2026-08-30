'use client';

import Link from 'next/link';
import { LogIn, LogOut, ShieldCheck, UserRound, UserRoundPlus } from 'lucide-react';
import { useOptionalAuth } from '@/auth/auth-provider';
import { useOptionalModerationCapabilities } from '@/moderation/moderation-capabilities';

export function AuthNav({ activePath }: { activePath: string }) {
  const auth = useOptionalAuth();
  const moderation = useOptionalModerationCapabilities();
  if (!auth) return <Link href="/login" className="sidebar__item"><LogIn size={20} /><span>Giriş Yap</span></Link>;
  if (auth.status === 'bootstrapping') return <div className="auth-nav-loading" aria-label="Oturum yükleniyor" />;
  if (auth.isRegistered) {
    const profile = auth.applicationUser?.profile;
    return <>{moderation?.capabilities?.canAccessModeration&&<Link href="/moderation" className="sidebar__item" aria-current={activePath.startsWith('/moderation')?'page':undefined}><ShieldCheck size={20}/><span>Moderasyon</span></Link>}<Link href={profile ? `/profile/${profile.username}` : '/onboarding'} className="sidebar__item" aria-current={activePath.startsWith('/profile') ? 'page' : undefined}><UserRound size={20} /><span>{profile?.displayName ?? 'Profili Tamamla'}</span></Link><button className="sidebar__item sidebar__button" onClick={() => void auth.signOut()}><LogOut size={20} /><span>Çıkış Yap</span></button></>;
  }
  if (auth.isGuest) return <><Link href="/register" className="sidebar__item"><UserRoundPlus size={20} /><span>Hesap Oluştur</span></Link><button className="sidebar__item sidebar__button" onClick={() => void auth.signOut()}><LogOut size={20} /><span>Misafir Oturumunu Kapat</span></button></>;
  return <Link href="/login" className="sidebar__item"><LogIn size={20} /><span>Giriş Yap</span></Link>;
}
