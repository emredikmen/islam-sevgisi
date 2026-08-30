import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { BlockedUsers } from './blocked-users';

const mocks = vi.hoisted(() => ({
  auth: { status: 'ready', isRegistered: true, firebaseUser: { uid: 'safe-test' } } as { status: string; isRegistered: boolean; firebaseUser: { uid: string } | null },
  blockedUsers: vi.fn(),
  unblock: vi.fn(),
}));

vi.mock('@/auth/auth-provider', () => ({ useAuth: () => mocks.auth }));
vi.mock('@/profile/profile-api', () => ({ profileApi: { blockedUsers: mocks.blockedUsers, unblock: mocks.unblock } }));
vi.mock('@/components/shell/app-shell', () => ({ AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>, PageHeader: ({ title }: { title: string }) => <h1>{title}</h1> }));

const target = { userId: 'user-2', username: 'target_user', displayName: 'Target User', avatarUrl: null };

describe('BlockedUsers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(mocks.auth, { status: 'ready', isRegistered: true, firebaseUser: { uid: 'safe-test' } });
    mocks.blockedUsers.mockResolvedValue({ items: [target], nextCursor: null });
    mocks.unblock.mockResolvedValue(undefined);
  });

  it('loads the authenticated actor list and renders minimal identity fields', async () => {
    render(<BlockedUsers />);
    expect(screen.getByLabelText('Engellenen kullanıcılar yükleniyor')).toBeVisible();
    expect(await screen.findByText('Target User')).toBeVisible();
    expect(screen.getByText('@target_user')).toBeVisible();
    expect(mocks.blockedUsers).toHaveBeenCalledWith(mocks.auth.firebaseUser, undefined);
  });

  it('renders the exact empty state', async () => {
    mocks.blockedUsers.mockResolvedValue({ items: [], nextCursor: null });
    render(<BlockedUsers />);
    expect(await screen.findByText('Henüz engellediğin bir kullanıcı yok.')).toBeVisible();
  });

  it('does not call unblock when confirmation is cancelled', async () => {
    render(<BlockedUsers />);
    fireEvent.click(await screen.findByRole('button', { name: 'Engeli Kaldır' }));
    expect(screen.getByRole('dialog', { name: 'Engeli kaldırmak istiyor musun?' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Vazgeç' }));
    expect(mocks.unblock).not.toHaveBeenCalled();
  });

  it('uses the existing unblock endpoint and removes the row after success', async () => {
    render(<BlockedUsers />);
    fireEvent.click(await screen.findByRole('button', { name: 'Engeli Kaldır' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Engeli Kaldır' }));
    await waitFor(() => expect(mocks.unblock).toHaveBeenCalledWith(mocks.auth.firebaseUser, 'target_user'));
    expect(await screen.findByText('Henüz engellediğin bir kullanıcı yok.')).toBeVisible();
  });

  it('keeps the row and dialog open when unblock fails', async () => {
    mocks.unblock.mockRejectedValue(new Error('network'));
    render(<BlockedUsers />);
    fireEvent.click(await screen.findByRole('button', { name: 'Engeli Kaldır' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Engeli Kaldır' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Engel kaldırılamadı.');
    expect(screen.getByText('Target User')).toBeVisible();
  });

  it('retries list errors and supports opaque cursor pagination', async () => {
    mocks.blockedUsers.mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce({ items: [target], nextCursor: 'opaque+/=' }).mockResolvedValueOnce({ items: [{ ...target, userId: 'user-3', username: 'other' }], nextCursor: null });
    render(<BlockedUsers />);
    fireEvent.click(await screen.findByRole('button', { name: 'Tekrar Dene' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Daha Fazla' }));
    await waitFor(() => expect(mocks.blockedUsers).toHaveBeenLastCalledWith(mocks.auth.firebaseUser, 'opaque+/='));
  });
});
