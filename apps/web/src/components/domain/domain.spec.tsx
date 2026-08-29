import { fireEvent, render, screen } from '@testing-library/react';
import { DhikrCatalogCard, DhikrFocusCard } from './dhikr';
import { PrayerTimesCard } from './feed-panels';
import { PostCard } from './post-card';
import { QuranAudioPlayer, QuranReadingSurface, QuranSideNavigation } from './quran';
import type { PostViewModel } from '@/social/types';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/auth/auth-provider', () => ({ useAuth: () => ({ firebaseUser: null, isRegistered: false, applicationUser: null }) }));

describe('domain presentation components', () => {
  it('renders text and media PostCard variants with accessible bookmark', () => {
    const base: PostViewModel = { id: 'post-1', content: 'Nötr demo metni', author: { displayName: 'Demo Kişi', username: 'demo', avatarUrl: null, accountType: 'STANDARD' }, media: [], likeCount: 0, isLiked: false, isBookmarked: false, createdAt: '2026-08-26T12:00:00.000Z' };
    const { rerender } = render(<PostCard post={base} />);
    expect(screen.getByText('Nötr demo metni')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Kaydet' })).toBeVisible();
    rerender(<PostCard post={{ ...base, author: { ...base.author, accountType: 'VERIFIED' }, media: [{ id: 'media-1', type: 'IMAGE', url: 'https://media.example/image.jpg', mimeType: 'image/jpeg', width: null, height: null, durationMs: null }] }} />);
    expect(screen.getByLabelText('Doğrulanmış hesap')).toBeVisible();
    expect(screen.getByRole('img', { name: 'Paylaşım görseli' })).toBeVisible();
  });

  it('keeps the home prayer panel honest while the provider is unavailable', () => {
    render(<PrayerTimesCard />);
    expect(screen.getByText('Sağlayıcı bekleniyor')).toBeVisible();
    expect(screen.getByText(/gerçek vakit sağlayıcısı henüz kullanıma hazır değil/i)).toBeVisible();
    expect(document.body.textContent).not.toMatch(/\d{2}:\d{2}/u);
  });

  it('keeps Quran meal, juz, and audio unavailable without fabricated text', () => {
    render(<><QuranSideNavigation /><QuranReadingSurface /><QuranAudioPlayer /></>);
    expect(screen.getByRole('tab', { name: /Cüzler/ })).toBeDisabled();
    expect(screen.getAllByText(/doğrulanmış meal API üzerinden/)).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Sesli okumayı oynat' })).toBeDisabled();
    expect(document.body.textContent).not.toMatch(/translationId|ayahId|[0-9a-f]{8}-[0-9a-f]{4}/iu);
  });

  it('labels the dhikr goal as personal and keeps catalog entries goal-free', () => {
    const { rerender } = render(<DhikrFocusCard />);
    expect(screen.getByText('Kişisel hedefin: 33')).toBeVisible();
    const counter = screen.getByRole('button', { name: 'Zikir sayacını artır' });
    fireEvent.click(counter);
    expect(screen.getByText('19')).toBeVisible();
    expect(screen.queryByText(/streak|seri/iu)).not.toBeInTheDocument();
    rerender(<DhikrCatalogCard title="Sübhânallah" arabic="سُبْحَانَ اللَّهِ" />);
    expect(screen.queryByText(/33|hedef/iu)).not.toBeInTheDocument();
  });
});
