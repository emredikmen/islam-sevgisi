import { fireEvent, render, screen } from '@testing-library/react';
import { DhikrCatalogCard, DhikrFocusCard } from './dhikr';
import { PrayerTimesCard } from './feed-panels';
import { PostCard } from './post-card';
import { QuranAudioPlayer, QuranReadingSurface, QuranSideNavigation } from './quran';

describe('domain presentation components', () => {
  it('renders text and media PostCard variants with accessible bookmark', () => {
    const base = { author: 'Demo Kişi', username: 'demo', timestamp: 'şimdi', text: 'Nötr demo metni', likeCount: 0, commentCount: 0 };
    const { rerender } = render(<PostCard post={base} />);
    expect(screen.getByText('Nötr demo metni')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Kaydet' })).toBeVisible();
    rerender(<PostCard post={{ ...base, verified: true, mediaLabel: 'Yer tutucu' }} />);
    expect(screen.getByLabelText('Doğrulanmış hesap')).toBeVisible();
    expect(screen.getByRole('img', { name: 'Yer tutucu' })).toBeVisible();
  });

  it('labels prayer times as non-authoritative demo data', () => {
    render(<PrayerTimesCard />);
    expect(screen.getByText('Demo')).toBeVisible();
    expect(screen.getByText(/gerçek vakitler W7/)).toBeVisible();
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
