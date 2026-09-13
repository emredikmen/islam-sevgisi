'use client';
import { Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from '@/auth/auth-provider';
import { Button, Card, Input } from '@/components/ui';
import { useDialogFocus } from '@/components/ui/dialog';

export function AccountDeletionCard() {
  const auth = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const needsPassword = (auth.firebaseUser?.providerData ?? []).some((provider) => provider.providerId === 'password');
  async function confirm() {
    if (pending) return;
    setPending(true); setError(null);
    try { await auth.deleteAccount(password || undefined); router.replace('/'); router.refresh(); }
    catch { setError('Hesabın şu anda silinemedi. Lütfen tekrar deneyin.'); }
    finally { setPending(false); }
  }
  return <><Card className="account-danger"><Trash2 aria-hidden="true" /><div><h3>Hesabımı Sil</h3><p>Hesabını ve sana ait verileri kalıcı olarak sil.</p></div><Button variant="danger" onClick={() => setOpen(true)}>Hesabımı Sil</Button></Card>{open && <DeletionDialog needsPassword={needsPassword} password={password} pending={pending} error={error} onPassword={setPassword} onClose={() => { if (!pending) { setOpen(false); setError(null); setPassword(''); } }} onConfirm={() => void confirm()} />}</>;
}

function DeletionDialog({ needsPassword, password, pending, error, onPassword, onClose, onConfirm }: { needsPassword: boolean; password: string; pending: boolean; error: string | null; onPassword: (value: string) => void; onClose: () => void; onConfirm: () => void }) {
  const ref = useDialogFocus(onClose);
  return <div className="modal-backdrop"><section ref={ref} className="auth-modal confirmation-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-account-title" aria-describedby="delete-account-description"><h2 id="delete-account-title">Hesabını silmek istiyor musun?</h2><p id="delete-account-description">Hesabın, profilin, gönderilerin ve sana ait uygulama verileri kalıcı olarak silinecek. Bu işlem geri alınamaz.</p>{needsPassword && <Input id="delete-account-password" label="Güvenliğin için şifreni yeniden gir" type="password" value={password} autoComplete="current-password" onChange={(event) => onPassword(event.target.value)} />}{!needsPassword && <p>Devam ederken kimliğini yeniden doğrulaman istenebilir.</p>}{error && <p className="dialog-error" role="alert">{error}</p>}<div className="dialog-actions"><Button variant="ghost" disabled={pending} onClick={onClose}>Vazgeç</Button><Button variant="danger" disabled={pending || needsPassword && !password} onClick={onConfirm}>{pending ? 'Hesap siliniyor…' : 'Hesabımı Sil'}</Button></div></section></div>;
}
