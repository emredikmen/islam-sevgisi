'use client';

import { Shield } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/auth/auth-provider';
import { AppShell, PageHeader } from '@/components/shell/app-shell';
import { Card } from '@/components/ui';
import { AccountDeletionCard } from './account-deletion-card';

export function AccountSettings() {
  const auth = useAuth();

  if (auth.status !== 'ready' || !auth.firebaseUser) {
    return <AppShell activePath="/settings"><Card className="state"><Shield className="state__icon" aria-hidden="true" /><h2>Ayarlar için giriş yapın</h2><p>Hesap ve gizlilik ayarlarına erişmek için devam edin.</p><Link className="button button--primary" href="/login?returnTo=%2Fsettings">Giriş Yap</Link></Card></AppShell>;
  }

  return <AppShell activePath="/settings"><PageHeader title="Ayarlar" description="Hesap ve gizlilik seçeneklerini yönetin." /><div className="settings-layout"><Card><h2>Gizlilik</h2><p>Engellediğiniz hesapları görüntüleyin ve yönetin.</p><Link className="button button--secondary" href="/settings/blocked-users">Engellenen Hesaplar</Link></Card><section aria-labelledby="account-settings-title"><h2 id="account-settings-title">Hesap</h2><AccountDeletionCard /></section></div></AppShell>;
}
