import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import FeedPage from './page';
import QuranPage from './quran/page';
import DhikrPage from './dhikr/page';
import PrayerTimesPage from './prayer-times/page';
import HadithPage from './hadith/page';
import SettingsPage from './settings/page';
import ProfilePage from './profile/[username]/page';

const pageAuth = vi.hoisted(() => ({ status: 'ready', firebaseUser: { uid: 'safe-test' }, applicationUser: { userType: 'GUEST', status: 'ACTIVE', profile: null }, isRegistered: false, isGuest: true, error: null, refreshApplicationUser: vi.fn() }));
vi.mock('@/auth/auth-provider', () => ({ useAuth: () => pageAuth, useOptionalAuth: () => pageAuth }));
vi.mock('@/social/social-api', () => ({ socialApi: { timeline: vi.fn().mockResolvedValue({ items: [], nextCursor: null }), explore: vi.fn().mockResolvedValue({ items: [], nextCursor: null }), bookmarks: vi.fn().mockResolvedValue({ items: [], nextCursor: null }), userPosts: vi.fn().mockResolvedValue({ items: [], nextCursor: null }) } }));
vi.mock('@/profile/profile-api', () => ({ profileApi: { get: vi.fn().mockResolvedValue({ username: 'demo', displayName: 'Demo', bio: null, avatarUrl: null, coverUrl: null, accountType: 'STANDARD', isPrivate: false, followerCount: 0, followingCount: 0, isSelf: false, isFollowing: false }) } }));
vi.mock('@/quran/quran-api', () => ({ quranApi: { listSurahs: vi.fn().mockResolvedValue([]), getSurah: vi.fn(), getProgress: vi.fn().mockResolvedValue({ progress: null }), getBookmarks: vi.fn().mockResolvedValue({ items: [], nextCursor: null, translationSource: null }), getReciters: vi.fn().mockResolvedValue({ items: [] }), getAudioTracks: vi.fn().mockResolvedValue({ surahNumber: 1, items: [] }) } }));
vi.mock('@/dhikr/dhikr-api', () => ({ dhikrApi: { predefined: vi.fn().mockResolvedValue({ items: [] }), personalized: vi.fn().mockResolvedValue({ items: [] }), routines: vi.fn().mockResolvedValue({ items: [] }), reminders: vi.fn().mockResolvedValue({ items: [] }) } }));
vi.mock('@/prayer/prayer-api', () => ({ prayerApi: { daily: vi.fn(), range: vi.fn(), qibla: vi.fn(), countries: vi.fn(() => new Promise(() => undefined)), cities: vi.fn(), districts: vi.fn(), districtDaily: vi.fn(), districtRange: vi.fn() } }));
vi.mock('@/hadith/hadith-api', () => ({ hadithApi: { collections: vi.fn().mockResolvedValue({ items: [] }), books: vi.fn(), list: vi.fn(), detail: vi.fn(), translations: vi.fn().mockResolvedValue({ items: [] }), topics: vi.fn().mockResolvedValue({ items: [] }), bookmarks: vi.fn().mockResolvedValue({ items: [], nextCursor: null }) } }));
vi.mock('@/notifications/notification-api', () => ({ notificationApi: { preferences: vi.fn().mockResolvedValue({ items: [{ type: 'DHIKR_REMINDER', enabled: false }, { type: 'PRAYER_REMINDER', enabled: false }] }), setPreference: vi.fn() } }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

describe('W1 static reference pages', () => {
  it('defines the approved design tokens', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/app/globals.css'), 'utf8');
    expect(css).toContain('--color-background: #f7f6f2');
    expect(css).toContain('--color-primary: #3f6b59');
    expect(css).toContain('--color-accent-gold: #b99b5f');
  });

  it('renders the real feed composer without demo product posts', async () => {
    render(<FeedPage />);
    expect(screen.getByRole('heading', { name: 'Ana Sayfa' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Paylaş' })).toBeDisabled();
    expect(screen.queryByText(/W1 görsel demosu|Deniz Kaya/)).not.toBeInTheDocument();
    expect(await screen.findByText('Henüz burada bir paylaşım yok.')).toBeVisible();
  });

  it('renders Quran and Dhikr integrated pages', async () => {
    const { rerender } = render(<QuranPage />);
    expect(screen.getByRole('heading', { name: 'Kur’an-ı Kerim' })).toBeVisible();
    expect(screen.queryByText(/meal olan Allah/iu)).not.toBeInTheDocument();
    rerender(<DhikrPage />);
    expect(screen.getByRole('heading', { name: 'Zikir' })).toBeVisible();
    expect(await screen.findByText('Gösterilebilecek doğrulanmış zikir bulunamadı.')).toBeVisible();
  });

  it('renders the real prayer and qibla location entry without fake times', async () => {
    render(<PrayerTimesPage />);
    expect(await screen.findByText('Konumlar yükleniyor…')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Namaz Vakitleri & Kıble' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Konumumu Kullan' })).toBeVisible();
    expect(document.body.textContent).not.toMatch(/05:42|07:10|13:18|16:54|19:31|20:52/u);
  });

  it('renders the real Hadith integration with an honest zero-data state', async () => {
    render(<HadithPage />);
    expect(screen.getByRole('heading', { name: 'Hadis' })).toBeVisible();
    expect(await screen.findByText('Hadis içerikleri henüz kullanıma hazır değil')).toBeVisible();
    expect(document.body.textContent).not.toMatch(/Günün Hadisi|Sahih|Hasen|Zayıf/u);
  });

  it('keeps the W4 profile route honest without fake profile data', async () => {
    render(await ProfilePage({ params: Promise.resolve({ username: 'demo' }) }));
    expect(await screen.findByRole('heading', { name: 'Demo' })).toBeVisible();
    expect(screen.getByText('@demo')).toBeVisible();
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/MODERATOR|ADMIN/u);
  });

  it('renders real notification preferences without claiming delivery', async () => {
    render(<SettingsPage />);
    expect(await screen.findByRole('switch', { name: 'Zikir hatırlatmaları' })).not.toBeChecked();
    expect(screen.getByRole('switch', { name: 'Namaz vakti hatırlatmaları' })).not.toBeChecked();
    expect(screen.getByText(/browser push henüz etkin değildir/)).toBeVisible();
  });
});
