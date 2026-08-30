import Link from 'next/link';
import { Bookmark, BookOpen, Clock3, Compass, House, MessageSquareQuote, Search, Settings, Sparkles } from 'lucide-react';
import type { ReactNode } from 'react';
import { AuthNav } from '@/components/auth/auth-nav';
import { MobileProfileLink } from '@/components/auth/mobile-profile-link';
import { MobileModerationLink } from '@/components/auth/mobile-moderation-link';

const navGroups = [
  [{ href: '/', label: 'Ana Sayfa', icon: House }, { href: '/explore', label: 'Keşfet', icon: Compass }, { href: '/search', label: 'Ara', icon: Search }],
  [{ href: '/quran', label: 'Kur’an', icon: BookOpen }, { href: '/dhikr', label: 'Zikir', icon: Sparkles }, { href: '/prayer-times', label: 'Namaz Vakitleri', icon: Clock3 }, { href: '/hadith', label: 'Hadis', icon: MessageSquareQuote }],
  [{ href: '/bookmarks', label: 'Kaydedilenler', icon: Bookmark }],
];

export function Sidebar({ activePath }: { activePath: string }) {
  return <aside className="sidebar"><Link href="/" className="brand"><strong>İslam Sevgisi</strong><span>Huzur ve Bilgi</span></Link><nav aria-label="Ana navigasyon">{navGroups.map((group, index) => <div className="sidebar__section" key={index}>{group.map(({ href, label, icon: Icon }) => <Link key={href} href={href} className="sidebar__item" aria-current={activePath === href ? 'page' : undefined}><Icon size={20} aria-hidden="true" /><span>{label}</span></Link>)}</div>)}</nav><div className="sidebar__bottom"><AuthNav activePath={activePath} /><Link href="/settings" className="sidebar__item" aria-current={activePath === '/settings' ? 'page' : undefined}><Settings size={20} /> <span>Ayarlar</span></Link></div></aside>;
}

export function AppShell({ activePath, children, rightPanel, layout = 'default' }: { activePath: string; children: ReactNode; rightPanel?: ReactNode; layout?: 'default' | 'wide' }) {
  const mobileLinks = [{ href: '/', label: 'Ana Sayfa', icon: House }, { href: '/search', label: 'Ara', icon: Search }, { href: '/quran', label: 'Kur’an', icon: BookOpen }, { href: '/dhikr', label: 'Zikir', icon: Sparkles }];
  return <div className="app-shell"><Sidebar activePath={activePath} /><main className={`app-main app-main--${layout}`}>{children}</main>{rightPanel && <aside className="right-panel" aria-label="İkincil içerik">{rightPanel}</aside>}<nav className="mobile-nav" aria-label="Mobil navigasyon">{mobileLinks.map(({ href, label, icon: Icon }) => <Link key={href} href={href} aria-current={activePath === href ? 'page' : undefined}><Icon size={20} aria-hidden="true" /><span>{label}</span></Link>)}<MobileModerationLink active={activePath === '/moderation'}/><MobileProfileLink activePath={activePath} /></nav></div>;
}

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <header className="page-header"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</header>;
}
