'use client';

import Link from 'next/link';
import { Bell, ChevronRight, Clock3, Shield, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/auth/auth-provider';
import { AppShell, PageHeader } from '@/components/shell/app-shell';
import { Button, Card, Skeleton } from '@/components/ui';
import { ApiClientError } from '@/lib/api-client';
import { notificationApi } from '@/notifications/notification-api';
import type { NotificationPreference, NotificationType } from '@/notifications/types';
import { AccountDeletionCard } from './account-deletion-card';

const details: Record<NotificationType, { title: string; description: string }> = {
  DHIKR_REMINDER: {
    title: 'Zikir hatırlatmaları',
    description: 'Kaydettiğin zikir hatırlatma tanımları için bildirim tercihi.',
  },
  PRAYER_REMINDER: {
    title: 'Namaz vakti hatırlatmaları',
    description: 'Gelecekteki namaz vakti bildirimleri için tercih. Vakit bazlı planlama henüz yok.',
  },
};

export function NotificationSettings() {
  const auth = useAuth();
  const user = auth.firebaseUser;
  const [items, setItems] = useState<NotificationPreference[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveErrors, setSaveErrors] = useState<Partial<Record<NotificationType, string>>>({});
  const [saving, setSaving] = useState<Partial<Record<NotificationType, boolean>>>({});
  const confirmed = useRef<Partial<Record<NotificationType, boolean>>>({});
  const intents = useRef<Partial<Record<NotificationType, boolean>>>({});
  const workers = useRef<Partial<Record<NotificationType, boolean>>>({});
  const mounted = useRef(true);

  const load = useCallback(async () => {
    if (!user || auth.status !== 'ready') return;
    setLoading(true);
    setLoadError(null);
    try {
      const response = await notificationApi.preferences(user);
      if (!mounted.current) return;
      confirmed.current = Object.fromEntries(response.items.map((item) => [item.type, item.enabled]));
      setItems(response.items);
    } catch {
      if (mounted.current) setLoadError('Bildirim tercihleri yüklenemedi.');
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, [auth.status, user]);

  useEffect(() => {
    mounted.current = true;
    if (auth.status === 'ready') queueMicrotask(() => void load());
    return () => { mounted.current = false; };
  }, [auth.status, load]);

  function change(type: NotificationType, enabled: boolean) {
    if (!user) return;
    intents.current[type] = enabled;
    setItems((current) => current.map((item) => item.type === type ? { ...item, enabled } : item));
    setSaveErrors((current) => ({ ...current, [type]: undefined }));
    if (workers.current[type]) return;
    workers.current[type] = true; setSaving((current) => ({ ...current, [type]: true }));
    void (async () => {
      while (intents.current[type] !== undefined) {
        const next = intents.current[type]!;
        delete intents.current[type];
        try {
          const saved = await notificationApi.setPreference(user, type, next);
          confirmed.current[type] = saved.enabled;
        } catch (cause) {
          if (intents.current[type] === undefined && mounted.current) {
            setItems((current) => current.map((item) => item.type === type
              ? { ...item, enabled: confirmed.current[type] ?? item.enabled }
              : item));
            setSaveErrors((current) => ({
              ...current,
              [type]: cause instanceof ApiClientError && cause.status === 429
                ? 'Çok fazla değişiklik yapıldı. Kısa bir süre sonra tekrar deneyin.'
                : 'Bildirim tercihi kaydedilemedi.',
            }));
          }
        }
      }
      workers.current[type] = false; if (mounted.current) setSaving((current) => ({ ...current, [type]: false }));
    })();
  }

  if (auth.status === 'bootstrapping') return <Shell><Loading /></Shell>;
  if (auth.status !== 'ready' || !user) {
    return <Shell><PageHeader title="Ayarlar" /><Card className="state"><Bell className="state__icon" /><h2>Bildirim tercihleri için devam edin</h2><p>Bu sayfayı açmanız otomatik misafir hesabı oluşturmaz.</p><Link className="button button--primary" href="/login?returnTo=%2Fsettings">Misafir Olarak Devam Et veya Giriş Yap</Link></Card></Shell>;
  }
  return <Shell><PageHeader title="Ayarlar" description="Hesabınıza ait tercihleri yönetin." /><section className="settings-section" aria-labelledby="notification-title"><header><Bell aria-hidden="true" /><div><h2 id="notification-title">Bildirimler</h2><p>Tercihleriniz açık onayla kaydedilir.</p></div></header>{loading ? <Loading /> : loadError ? <Card className="state state--error"><p role="alert">{loadError}</p><Button onClick={() => void load()}>Tekrar Dene</Button></Card> : <div className="preference-list">{items.map((item) => <Card className="preference-row" key={item.type}><div><label htmlFor={`preference-${item.type}`}>{details[item.type].title}</label><p>{details[item.type].description}</p>{saveErrors[item.type] && <small id={`error-${item.type}`} role="alert">{saveErrors[item.type]}</small>}</div><span className="switch"><input id={`preference-${item.type}`} type="checkbox" role="switch" checked={item.enabled} aria-describedby={saveErrors[item.type] ? `error-${item.type}` : undefined} onChange={(event) => change(item.type, event.target.checked)} /><span aria-hidden="true" /></span>{saving[item.type] && <small role="status">Kaydediliyor…</small>}</Card>)}</div>}<Card className="delivery-boundary"><Clock3 aria-hidden="true" /><div><h3>Tercih ve gönderim farklıdır</h3><p>Bildirim tercihleriniz ve zikir hatırlatma tanımlarınız kaydedilir. Bildirim gönderim altyapısı, scheduler ve browser push henüz etkin değildir.</p><Link className="button button--secondary" href="/dhikr">Zikir hatırlatmalarını yönet</Link></div></Card></section><section className="settings-section" aria-labelledby="privacy-title"><header><Shield aria-hidden="true" /><div><h2 id="privacy-title">Gizlilik</h2><p>Sosyal deneyimindeki görünürlük tercihlerini yönet.</p></div></header><Link className="settings-link-card" href="/settings/blocked-users"><span><strong>Engellenen Kullanıcılar</strong><small>Engellediğin kişileri görüntüle ve yönet</small></span><ChevronRight aria-hidden="true" /></Link></section></Shell>;
}

function Shell({ children }: { children: React.ReactNode }) { const auth=useAuth(); return <AppShell activePath="/settings" layout="wide">{children}{auth.firebaseUser&&typeof auth.deleteAccount==='function'&&<section className="settings-section" aria-labelledby="account-title"><header><Trash2 aria-hidden="true"/><div><h2 id="account-title">Hesap</h2><p>Hesabına ait kalıcı işlemleri yönet.</p></div></header><AccountDeletionCard/></section>}</AppShell>; }
function Loading() { return <div className="settings-loading" role="status" aria-label="Bildirim tercihleri yükleniyor"><Skeleton /><Skeleton /></div>; }
