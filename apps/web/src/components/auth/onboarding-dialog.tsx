'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAuth } from '@/auth/auth-provider';
import { Button, Input, Textarea } from '@/components/ui';

export function OnboardingDialog() {
  const auth = useAuth();
  const usernameRef = useRef<HTMLInputElement>(null);
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const open = auth.isRegistered && auth.applicationUser?.onboardingRequired === true;
  useEffect(() => { if (open) usernameRef.current?.focus(); }, [open]);
  if (!open) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPending(true); setMessage(null);
    try { await auth.completeOnboarding({ username, displayName, bio: bio || null }); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Profil tamamlanamadı.'); }
    finally { setPending(false); }
  }

  return <div className="modal-backdrop"><section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="onboarding-title"><h2 id="onboarding-title">Profilini tamamla</h2><p>Sosyal özellikler için yalnız kullanıcı adı ve görünen ad gereklidir.</p><form onSubmit={submit}><label className="field" htmlFor="onboarding-username"><span>Kullanıcı adı</span><input ref={usernameRef} id="onboarding-username" minLength={3} maxLength={30} pattern="[a-z0-9_]+" required value={username} onChange={(event) => setUsername(event.target.value.toLowerCase())} /></label><Input id="onboarding-display-name" label="Görünen ad" minLength={1} maxLength={50} required value={displayName} onChange={(event) => setDisplayName(event.target.value)} /><Textarea id="onboarding-bio" label="Kısa açıklama (isteğe bağlı)" maxLength={300} value={bio} onChange={(event) => setBio(event.target.value)} />{message && <p role="alert" className="auth-error">{message}</p>}<Button type="submit" disabled={pending}>{pending ? 'Kaydediliyor…' : 'Profili Tamamla'}</Button></form></section></div>;
}
