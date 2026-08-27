import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { FollowListDialog } from './follow-list-dialog';

const mocks = vi.hoisted(() => ({ followers: vi.fn(), following: vi.fn(), close: vi.fn() }));
vi.mock('@/profile/profile-api', () => ({ profileApi: { followers: mocks.followers, following: mocks.following } }));
const user = { uid: 'safe' } as never;
const item = (username: string, accountType: 'STANDARD' | 'VERIFIED' = 'STANDARD') => ({ username, displayName: username, avatarUrl: `https://media.example/${username}.jpg`, accountType, isFollowing: false });

describe('FollowListDialog', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it.each([['followers', 'Takipçiler'], ['following', 'Takip Edilenler']] as const)('loads the real %s endpoint and supports empty state', async (direction, heading) => {
    mocks[direction].mockResolvedValue({ items: [], nextCursor: null });
    render(<FollowListDialog user={user} username="target" direction={direction} onClose={mocks.close} />);
    expect(await screen.findByRole('heading', { name: heading })).toBeVisible();
    expect(await screen.findByText('Henüz kimse yok.')).toBeVisible();
    expect(mocks[direction]).toHaveBeenCalledWith(user, 'target', undefined);
  });

  it('paginates opaque cursors, deduplicates usernames and links real profiles', async () => {
    mocks.followers.mockResolvedValueOnce({ items: [item('one', 'VERIFIED')], nextCursor: 'opaque+/=' }).mockResolvedValueOnce({ items: [item('one'), item('two')], nextCursor: null });
    render(<FollowListDialog user={user} username="target" direction="followers" onClose={mocks.close} />);
    expect(await screen.findByRole('link', { name: /one/ })).toHaveAttribute('href', '/profile/one');
    fireEvent.click(screen.getByRole('button', { name: 'Daha fazla göster' }));
    await waitFor(() => expect(mocks.followers).toHaveBeenLastCalledWith(user, 'target', 'opaque+/='));
    expect(screen.getAllByRole('link')).toHaveLength(2);
    expect(screen.getByRole('link', { name: /two/ })).toHaveAttribute('href', '/profile/two');
  });

  it('shows a retry without discarding the dialog after an error', async () => {
    mocks.following.mockRejectedValueOnce(new Error('Güvenli hata')).mockResolvedValueOnce({ items: [], nextCursor: null });
    render(<FollowListDialog user={user} username="target" direction="following" onClose={mocks.close} />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Güvenli hata');
    fireEvent.click(screen.getByRole('button', { name: 'Tekrar Dene' }));
    expect(await screen.findByText('Henüz kimse yok.')).toBeVisible();
  });
});
