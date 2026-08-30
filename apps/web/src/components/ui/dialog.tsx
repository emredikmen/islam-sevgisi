'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { Button } from './index';

export function useDialogFocus(onClose: () => void) {
  const dialogRef = useRef<HTMLElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);
  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const first = dialogRef.current?.querySelector<HTMLElement>('button, input, select, textarea, a[href], [tabindex]:not([tabindex="-1"])');
    first?.focus();
    const handleKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); onCloseRef.current(); } };
    document.addEventListener('keydown', handleKeyDown);
    return () => { document.removeEventListener('keydown', handleKeyDown); previous?.focus(); };
  }, []);
  return dialogRef;
}

export function ConfirmationDialog({ title, description, confirmLabel, pending = false, onConfirm, onClose }: { title: string; description: ReactNode; confirmLabel: string; pending?: boolean; onConfirm: () => void; onClose: () => void }) {
  const dialogRef = useDialogFocus(onClose);
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section ref={dialogRef} className="auth-modal confirmation-dialog" role="alertdialog" aria-modal="true" aria-labelledby="confirmation-title" aria-describedby="confirmation-description"><h2 id="confirmation-title">{title}</h2><p id="confirmation-description">{description}</p><div className="dialog-actions"><Button type="button" variant="ghost" disabled={pending} onClick={onClose}>Vazgeç</Button><Button type="button" variant="danger" disabled={pending} onClick={onConfirm}>{pending ? 'İşleniyor…' : confirmLabel}</Button></div></section></div>;
}

export function StandardConfirmationDialog({ title, description, confirmLabel, pending = false, error, onConfirm, onClose }: { title: string; description: ReactNode; confirmLabel: string; pending?: boolean; error?: string | null; onConfirm: () => void; onClose: () => void }) {
  const dialogRef = useDialogFocus(onClose);
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section ref={dialogRef} className="auth-modal confirmation-dialog" role="dialog" aria-modal="true" aria-labelledby="standard-confirmation-title" aria-describedby="standard-confirmation-description"><h2 id="standard-confirmation-title">{title}</h2><p id="standard-confirmation-description">{description}</p>{error && <p className="dialog-error" role="alert">{error}</p>}<div className="dialog-actions"><Button type="button" variant="ghost" disabled={pending} onClick={onClose}>Vazgeç</Button><Button type="button" disabled={pending} onClick={onConfirm}>{pending ? 'İşleniyor…' : confirmLabel}</Button></div></section></div>;
}
