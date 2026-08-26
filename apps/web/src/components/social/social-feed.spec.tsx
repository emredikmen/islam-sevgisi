import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { SocialFeed } from './social-feed';

const mocks = vi.hoisted(() => ({ timeline: vi.fn(), explore: vi.fn(), bookmarks: vi.fn(), push: vi.fn(), auth: { status: 'ready', firebaseUser: { uid: 'safe' }, applicationUser: { userType: 'GUEST', status: 'ACTIVE', profile: null }, isRegistered: false, isGuest: true, error: null, refreshApplicationUser: vi.fn() } }));
vi.mock('@/auth/auth-provider', () => ({ useAuth: () => mocks.auth }));
vi.mock('@/social/social-api', () => ({ socialApi: { timeline: mocks.timeline, explore: mocks.explore, bookmarks: mocks.bookmarks } }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: mocks.push }) }));
const post = (id: string) => ({ id, content: `Post ${id}`, author: { username: 'user', displayName: 'User', avatarUrl: null, accountType: 'STANDARD' as const }, media: [], likeCount: 0, isLiked: false, isBookmarked: false, createdAt: '2026-08-26T12:00:00.000Z' });

describe('SocialFeed', () => {
  beforeEach(() => { mocks.timeline.mockReset(); mocks.explore.mockReset(); mocks.bookmarks.mockReset(); Object.assign(mocks.auth, { status: 'ready', firebaseUser: { uid: 'safe' }, isRegistered: false, error: null }); });
  it('renders loading then timeline success', async () => { let resolve!: (value: unknown) => void; mocks.timeline.mockReturnValue(new Promise((done) => { resolve = done; })); render(<SocialFeed mode="timeline" />); expect(await screen.findByLabelText('Akış yükleniyor')).toBeVisible(); await act(async () => resolve({ items: [post('1')], nextCursor: null })); expect(await screen.findByText('Post 1')).toBeVisible(); });
  it('renders honest empty state', async () => { mocks.timeline.mockResolvedValue({ items: [], nextCursor: null }); render(<SocialFeed mode="timeline" />); expect(await screen.findByText('Henüz burada bir paylaşım yok.')).toBeVisible(); });
  it('renders an error and retries', async () => { mocks.timeline.mockRejectedValueOnce(new Error('Ağ yok')).mockResolvedValueOnce({ items: [post('1')], nextCursor: null }); render(<SocialFeed mode="timeline" />); expect(await screen.findByText('Ağ yok')).toBeVisible(); fireEvent.click(screen.getByRole('button', { name: 'Tekrar Dene' })); expect(await screen.findByText('Post 1')).toBeVisible(); });
  it('loads another page and deduplicates post ids', async () => { mocks.timeline.mockResolvedValueOnce({ items: [post('1')], nextCursor: 'next' }).mockResolvedValueOnce({ items: [post('1'), post('2')], nextCursor: null }); render(<SocialFeed mode="timeline" />); await screen.findByText('Post 1'); fireEvent.click(screen.getByRole('button', { name: 'Daha fazla göster' })); await screen.findByText('Post 2'); expect(screen.getAllByText('Post 1')).toHaveLength(1); });
  it('loads explore independently', async () => { mocks.explore.mockResolvedValue({ items: [post('2')], nextCursor: null }); render(<SocialFeed mode="explore" />); expect(await screen.findByText('Post 2')).toBeVisible(); expect(mocks.explore).toHaveBeenCalled(); });
  it('does not fetch or create a guest while unauthenticated', async () => { Object.assign(mocks.auth, { status: 'unauthenticated', firebaseUser: null }); render(<SocialFeed mode="timeline" />); expect(screen.getByText('Akışı görmek için devam edin')).toBeVisible(); await waitFor(() => expect(mocks.timeline).not.toHaveBeenCalled()); });
  it('keeps guest bookmarks private and points to registration', () => { render(<SocialFeed mode="bookmarks" />); expect(screen.getByText('Kaydetmek için hesap oluşturun')).toBeVisible(); expect(mocks.bookmarks).not.toHaveBeenCalled(); });
});
