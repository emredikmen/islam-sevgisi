import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react';
import { AlertCircle, BadgeCheck, CheckCircle2, Search } from 'lucide-react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export function Button({ variant = 'primary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return <button className={`button button--${variant} ${className}`} {...props} />;
}

export function IconButton({ label, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; children: ReactNode }) {
  return <button className="icon-button" aria-label={label} title={label} {...props}>{children}</button>;
}

export function Input({ label, id, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; id: string }) {
  return <label className="field" htmlFor={id}><span>{label}</span><input id={id} {...props} /></label>;
}

export function SearchInput({ label = 'Ara', ...props }: InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  return <label className="search-input"><Search size={18} aria-hidden="true" /><span className="sr-only">{label}</span><input aria-label={label} {...props} /></label>;
}

export function Textarea({ label, id, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; id: string }) {
  return <label className="field" htmlFor={id}><span>{label}</span><textarea id={id} {...props} /></label>;
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`card ${className}`}>{children}</section>;
}

export function Avatar({ name, src, size = 'md' }: { name: string; src?: string | null; size?: 'sm' | 'md' | 'lg' }) {
  const initials = name.split(' ').map((part) => part[0]).join('').slice(0, 2);
  return <span className={`avatar avatar--${size}`} aria-label={`${name} avatarı`}>{src ? <img // eslint-disable-line @next/next/no-img-element
    src={src} alt="" loading="lazy" /> : initials}</span>;
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'success' | 'warning' }) {
  return <span className={`badge badge--${tone}`}>{children}</span>;
}

export function VerifiedBadge() {
  return <span className="verified-badge" title={'Do\u011frulanm\u0131\u015f hesap'} aria-label={'Do\u011frulanm\u0131\u015f hesap'}><BadgeCheck size={17} /></span>;
}

export function OfficialBadge() {
  return <span className="official-badge"><CheckCircle2 size={13} aria-hidden="true" /> Resmî</span>;
}

export interface TabItem { id: string; label: string; disabled?: boolean; note?: string }
export function Tabs({ items, selected }: { items: TabItem[]; selected: string }) {
  return <div className="tabs" role="tablist">{items.map((item) => <button key={item.id} role="tab" aria-selected={item.id === selected} disabled={item.disabled} className="tab">{item.label}{item.note && <small>{item.note}</small>}</button>)}</div>;
}

export function Divider() { return <hr className="divider" />; }
export function Skeleton({ className = '' }: { className?: string }) { return <span className={`skeleton ${className}`} aria-label="Yükleniyor" />; }

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <Card className="state"><span className="state__icon" aria-hidden="true">○</span><h2>{title}</h2><p>{description}</p>{action}</Card>;
}

export function ErrorState({ title = 'Bir sorun oluştu', description = 'İçerik şu anda gösterilemiyor.' }: { title?: string; description?: string }) {
  return <Card className="state state--error"><AlertCircle aria-hidden="true" /><h2>{title}</h2><p>{description}</p></Card>;
}

export function Toast({ tone, children }: { tone: 'success' | 'error' | 'info'; children: ReactNode }) {
  return <div className={`toast toast--${tone}`} role="status">{children}</div>;
}

export function Dropdown({ label, children }: { label: string; children: ReactNode }) {
  return <details className="dropdown"><summary aria-label={label}>•••</summary><div className="dropdown__menu">{children}</div></details>;
}

export function Dialog({ title, children }: { title: string; children: ReactNode }) {
  return <div className="dialog-preview" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><h2 id="dialog-title">{title}</h2>{children}</div>;
}
