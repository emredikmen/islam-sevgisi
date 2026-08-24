import { render, screen } from '@testing-library/react';
import { Sidebar } from './app-shell';

describe('Sidebar', () => {
  it('renders required navigation in the correct route structure', () => {
    render(<Sidebar activePath="/dhikr" />);
    const expected = new Map([
      ['Ana Sayfa', '/'], ['Keşfet', '/explore'], ['Kur’an', '/quran'], ['Zikir', '/dhikr'],
      ['Namaz Vakitleri', '/prayer-times'], ['Hadis', '/hadith'], ['Kaydedilenler', '/bookmarks'],
      ['Profil', '/profile/demo'], ['Ayarlar', '/settings'],
    ]);
    for (const [label, href] of expected) expect(screen.getByRole('link', { name: label })).toHaveAttribute('href', href);
    expect(screen.getByRole('link', { name: 'Zikir' })).toHaveAttribute('aria-current', 'page');
  });
});
