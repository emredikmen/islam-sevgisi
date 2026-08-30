'use client';

import { useState, type FormEvent } from 'react';
import type { ReportInput, ReportReason } from '@/profile/types';
import { Button, Textarea } from '@/components/ui';
import { useDialogFocus } from '@/components/ui/dialog';

const reasons: Array<{ value: ReportReason; label: string }> = [
  { value: 'SPAM', label: 'Spam' }, { value: 'HARASSMENT', label: 'Taciz' }, { value: 'HATE', label: 'Nefret söylemi' },
  { value: 'FALSE_RELIGIOUS_INFORMATION', label: 'Yanlış dini bilgi' }, { value: 'SEXUAL_CONTENT', label: 'Cinsel içerik' },
  { value: 'VIOLENCE', label: 'Şiddet' }, { value: 'OTHER', label: 'Diğer' },
];

export function ReportDialog({ targetLabel, onSubmit, onClose }: { targetLabel: string; onSubmit: (input: ReportInput) => Promise<void>; onClose: () => void }) {
  const dialogRef = useDialogFocus(onClose);
  const [reason, setReason] = useState<ReportReason>('SPAM'); const [description, setDescription] = useState(''); const [pending, setPending] = useState(false); const [error, setError] = useState<string | null>(null); const [success, setSuccess] = useState(false);
  async function submit(event: FormEvent) { event.preventDefault(); if (pending) return; setPending(true); setError(null); try { await onSubmit({ reason, description: description.trim() || null }); setSuccess(true); setDescription(''); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Bildirim gönderilemedi.'); } finally { setPending(false); } }
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !pending) onClose(); }}><section ref={dialogRef} className="auth-modal report-dialog" role="dialog" aria-modal="true" aria-labelledby="report-title"><h2 id="report-title">Bildir</h2>{success ? <><p role="status">Bildirimin alındı.</p><Button onClick={onClose}>Kapat</Button></> : <form onSubmit={submit}><p><strong>{targetLabel}</strong> için uygun nedeni seçin. Bildirim ve engelleme ayrı işlemlerdir.</p><label className="field" htmlFor="report-reason"><span>Neden</span><select id="report-reason" value={reason} onChange={(event) => setReason(event.target.value as ReportReason)}>{reasons.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label><Textarea id="report-description" label="Açıklama (isteğe bağlı)" maxLength={1000} value={description} onChange={(event) => setDescription(event.target.value)} />{error && <p className="auth-error" role="alert">{error}</p>}<div className="dialog-actions"><Button type="button" variant="ghost" disabled={pending} onClick={onClose}>Vazgeç</Button><Button type="submit" disabled={pending}>{pending ? 'Gönderiliyor…' : 'Bildir'}</Button></div></form>}</section></div>;
}
