'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button, Card, Input } from '@/components/ui';
import { useAuth } from '@/auth/auth-provider';
import { safeReturnPath } from '@/auth/return-path';

export function AuthPanel({ mode, returnTo }: { mode: 'login' | 'register'; returnTo?: string }) {
  const auth = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const destination = safeReturnPath(returnTo);

  async function perform(operation: () => Promise<void>) {
    setPending(true); setMessage(null);
    try { await operation(); setPassword(''); router.replace(destination); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'İşlem tamamlanamadı.'); }
    finally { setPending(false); }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void perform(() => mode === 'register' ? auth.signUpWithEmail(email, password) : auth.signInWithEmail(email, password));
  }

  const visibleError = message ?? auth.error;
  return <main className="auth-page"><Link className="auth-brand" href="/">İslam Sevgisi</Link><Card className="auth-panel"><header><span className="eyebrow">Güvenli oturum</span><h1>{mode === 'login' ? 'Giriş Yap' : 'Hesap Oluştur'}</h1><p>Sakin, modern ve güvenilir bir manevi yaşam alanı.</p></header>{auth.isAnonymous && <p className="auth-notice">Misafir oturumunuz aktif. Kayıt sırasında mevcut kimliğiniz korunur.</p>}<Button type="button" variant="secondary" disabled={pending} onClick={() => void perform(auth.signInWithGoogle)}>Google ile devam et</Button><div className="auth-separator"><span>E-posta ile devam et</span></div><form onSubmit={submit}><Input id={`${mode}-email`} label="E-posta" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /><Input id={`${mode}-password`} label="Parola" type="password" minLength={6} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} required value={password} onChange={(event) => setPassword(event.target.value)} />{visibleError && <p className="auth-error" role="alert">{visibleError}</p>}<Button type="submit" disabled={pending}>{pending ? 'İşleniyor…' : mode === 'login' ? 'Giriş Yap' : 'Kayıt Ol'}</Button></form><footer>{mode === 'login' ? <p>Yeni misiniz? <Link href={`/register?returnTo=${encodeURIComponent(destination)}`}>Hesap oluşturun</Link></p> : <p>Zaten hesabınız var mı? <Link href={`/login?returnTo=${encodeURIComponent(destination)}`}>Giriş yapın</Link></p>}<Button type="button" variant="ghost" disabled={pending || auth.isAnonymous} onClick={() => void perform(auth.continueAsGuest)}>Misafir olarak devam et</Button></footer></Card></main>;
}
