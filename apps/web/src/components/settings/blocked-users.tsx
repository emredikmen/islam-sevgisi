'use client';

import Link from 'next/link';
import { ShieldOff } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/auth/auth-provider';
import { AppShell, PageHeader } from '@/components/shell/app-shell';
import { StandardConfirmationDialog } from '@/components/ui/dialog';
import { Avatar, Button, Card, Skeleton } from '@/components/ui';
import { profileApi } from '@/profile/profile-api';
import type { BlockedUserViewModel } from '@/profile/types';

export function BlockedUsers() {
  const auth = useAuth();
  const user = auth.firebaseUser;
  const [items, setItems] = useState<BlockedUserViewModel[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<BlockedUserViewModel | null>(null);
  const [unblocking, setUnblocking] = useState(false);
  const [unblockError, setUnblockError] = useState<string | null>(null);
  const requestRef = useRef(0);

  const load = useCallback(async (nextCursor?: string) => {
    if (!user || auth.status !== 'ready' || !auth.isRegistered) return;
    const request = ++requestRef.current;
    if (nextCursor) setLoadingMore(true);
    else setLoading(true);
    setError(null);
    try {
      const page = await profileApi.blockedUsers(user, nextCursor);
      if (request !== requestRef.current) return;
      setItems((current) => nextCursor
        ? Array.from(new Map([...current, ...page.items].map((item) => [item.userId, item])).values())
        : page.items);
      setCursor(page.nextCursor);
    } catch {
      if (request === requestRef.current) setError('Engellenen kullanıcılar yüklenemedi.');
    } finally {
      if (request === requestRef.current) { setLoading(false); setLoadingMore(false); }
    }
  }, [auth.isRegistered, auth.status, user]);

  useEffect(() => { if (auth.status === 'ready' && auth.isRegistered) queueMicrotask(() => void load()); }, [auth.isRegistered, auth.status, load]);

  async function unblock() {
    if (!user || !selected) return;
    setUnblocking(true); setUnblockError(null);
    try {
      await profileApi.unblock(user, selected.username);
      setItems((current) => current.filter((item) => item.userId !== selected.userId));
      setSelected(null);
    } catch {
      setUnblockError('Engel kaldırılamadı. Lütfen tekrar deneyin.');
    } finally {
      setUnblocking(false);
    }
  }

  if (auth.status === 'bootstrapping') return <Shell><Loading /></Shell>;
  if (auth.status !== 'ready' || !user) return <Shell><PageHeader title="Engellenen Kullanıcılar" /><Card className="state"><ShieldOff className="state__icon" /><h2>Devam etmek için giriş yap</h2><Link className="button button--primary" href="/login?returnTo=%2Fsettings%2Fblocked-users">Giriş Yap</Link></Card></Shell>;
  if (!auth.isRegistered) return <Shell><PageHeader title="Engellenen Kullanıcılar" /><Card className="state"><ShieldOff className="state__icon" /><h2>Üyelik gerekiyor</h2><p>Kullanıcıları engellemek ve engel listeni yönetmek için hesabını tamamla.</p><Link className="button button--primary" href="/register?returnTo=%2Fsettings%2Fblocked-users">Hesabını Tamamla</Link></Card></Shell>;

  return <Shell><PageHeader title="Engellenen Kullanıcılar" description="Engellediğin kişileri görüntüle ve yönet." />{loading ? <Loading /> : error ? <Card className="state state--error"><p role="alert">{error}</p><Button onClick={() => void load()}>Tekrar Dene</Button></Card> : items.length === 0 ? <Card className="state"><ShieldOff className="state__icon" /><h2>Henüz engellediğin bir kullanıcı yok.</h2></Card> : <section className="blocked-user-list" aria-label="Engellenen kullanıcılar">{items.map((item) => <Card className="blocked-user-row" key={item.userId}><div className="blocked-user-identity"><Avatar name={item.displayName} src={item.avatarUrl} /><span><strong>{item.displayName}</strong><small>@{item.username}</small></span></div><Button variant="secondary" onClick={() => { setSelected(item); setUnblockError(null); }}>Engeli Kaldır</Button></Card>)}{error && <p role="alert">{error}</p>}{cursor && <Button variant="secondary" disabled={loadingMore} onClick={() => void load(cursor)}>{loadingMore ? 'Yükleniyor…' : 'Daha Fazla'}</Button>}</section>}{selected && <StandardConfirmationDialog title="Engeli kaldırmak istiyor musun?" description="Bu kişi profilini ve herkese açık içeriklerini tekrar görebilecek." confirmLabel="Engeli Kaldır" pending={unblocking} error={unblockError} onClose={() => { if (!unblocking) setSelected(null); }} onConfirm={() => void unblock()} />}</Shell>;
}

function Shell({ children }: { children: React.ReactNode }) { return <AppShell activePath="/settings" layout="wide">{children}</AppShell>; }
function Loading() { return <div className="settings-loading" role="status" aria-label="Engellenen kullanıcılar yükleniyor"><Skeleton /><Skeleton /></div>; }
