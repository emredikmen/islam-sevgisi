import { render, screen } from '@testing-library/react';
import { AppShell, Sidebar } from './app-shell';

describe('Sidebar', () => {
  it('renders required navigation in the correct route structure', () => {
    render(<Sidebar activePath="/dhikr" />);
    const expected = new Map([
      ['Ana Sayfa', '/'], ['Keşfet', '/explore'], ['Kur’an', '/quran'], ['Zikir', '/dhikr'],
      ['Namaz Vakitleri', '/prayer-times'], ['Kaydedilenler', '/bookmarks'],
      ['Giriş Yap', '/login'], ['Ayarlar', '/settings'],
    ]);
    for (const [label, href] of expected) expect(screen.getByRole('link', { name: label })).toHaveAttribute('href', href);
    expect(screen.getByRole('link', { name: 'Zikir' })).toHaveAttribute('aria-current', 'page');
    expect(screen.queryByRole('link', { name: 'Hadis' })).not.toBeInTheDocument();
  });
});

describe('AppShell mobile navigation', () => {
  it('marks the active mobile route semantically', () => {
    render(<AppShell activePath="/quran">İçerik</AppShell>);
    expect(screen.getAllByRole('link', { name: 'Kur’an' }).at(-1)).toHaveAttribute('aria-current', 'page');
    expect(screen.getAllByRole('link', { name: 'Ana Sayfa' }).at(-1)).not.toHaveAttribute('aria-current');
  });
});
