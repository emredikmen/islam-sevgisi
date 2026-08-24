import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import FeedPage from './page';
import QuranPage from './quran/page';
import DhikrPage from './dhikr/page';
import ProfilePage from './profile/[username]/page';

describe('W1 static reference pages', () => {
  it('defines the approved design tokens', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/app/globals.css'), 'utf8');
    expect(css).toContain('--color-background: #f7f6f2');
    expect(css).toContain('--color-primary: #3f6b59');
    expect(css).toContain('--color-accent-gold: #b99b5f');
  });

  it('renders the feed without a networked composer', () => {
    render(<FeedPage />);
    expect(screen.getByRole('heading', { name: 'Ana Sayfa' })).toBeVisible();
    expect(
      screen.getAllByRole('button', { name: 'Paylaş' }).some((button) => button.hasAttribute('disabled')),
    ).toBe(true);
    expect(screen.getByText(/paylaşım gönderilmez/)).toBeVisible();
  });

  it('renders Quran and Dhikr reference pages', () => {
    const { rerender } = render(<QuranPage />);
    expect(screen.getByRole('heading', { name: 'Kur’an-ı Kerim' })).toBeVisible();
    expect(screen.queryByText(/meal olan Allah/iu)).not.toBeInTheDocument();
    rerender(<DhikrPage />);
    expect(screen.getByRole('heading', { name: 'Zikir' })).toBeVisible();
  });

  it('renders a social profile without authorization roles and reuses posts', async () => {
    render(await ProfilePage({ params: Promise.resolve({ username: 'demo' }) }));
    expect(screen.getByRole('heading', { name: 'Ahmet Yılmaz' })).toBeVisible();
    expect(screen.getByText('Takipçi')).toBeVisible();
    expect(screen.getAllByRole('article')).toHaveLength(2);
    expect(document.body.textContent).not.toMatch(/MODERATOR|ADMIN/u);
  });
});
