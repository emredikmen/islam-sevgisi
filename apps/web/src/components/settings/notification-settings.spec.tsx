import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ApiClientError } from '@/lib/api-client';
import { NotificationSettings } from './notification-settings';

const mocks = vi.hoisted(() => ({
  auth: { status: 'ready', firebaseUser: { uid: 'safe-test' } } as {
    status: string;
    firebaseUser: { uid: string } | null;
  },
  preferences: vi.fn(),
  setPreference: vi.fn(),
}));

vi.mock('@/auth/auth-provider', () => ({ useAuth: () => mocks.auth }));
vi.mock('@/notifications/notification-api', () => ({
  notificationApi: {
    preferences: mocks.preferences,
    setPreference: mocks.setPreference,
  },
}));
vi.mock('@/components/shell/app-shell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  PageHeader: ({ title }: { title: string }) => <h1>{title}</h1>,
}));

const preferences = {
  items: [
    { type: 'DHIKR_REMINDER', enabled: true },
    { type: 'PRAYER_REMINDER', enabled: false },
  ],
};

describe('NotificationSettings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(mocks.auth, { status: 'ready', firebaseUser: { uid: 'safe-test' } });
    mocks.preferences.mockResolvedValue(preferences);
    mocks.setPreference.mockImplementation(async (_user, type, enabled) => ({ type, enabled }));
  });

  it('loads the exact backend preferences and explains delivery boundaries', async () => {
    render(<NotificationSettings />);
    expect(screen.getByLabelText('Bildirim tercihleri yükleniyor')).toBeVisible();
    expect(await screen.findByRole('switch', { name: 'Zikir hatırlatmaları' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'Namaz vakti hatırlatmaları' })).not.toBeChecked();
    expect(screen.getByText(/scheduler ve browser push henüz etkin değildir/)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Zikir hatırlatmalarını yönet' })).toHaveAttribute('href', '/dhikr');
    expect(mocks.preferences).toHaveBeenCalledWith(mocks.auth.firebaseUser);
    expect(screen.getByRole('heading', { name: 'Gizlilik' })).toBeVisible();
    expect(screen.getByRole('link', { name: /Engellenen Kullanıcılar/ })).toHaveAttribute('href', '/settings/blocked-users');
  });

  it('persists a preference using the authenticated actor', async () => {
    render(<NotificationSettings />);
    const prayer = await screen.findByRole('switch', { name: 'Namaz vakti hatırlatmaları' });
    fireEvent.click(prayer);
    await waitFor(() => expect(mocks.setPreference).toHaveBeenCalledWith(
      mocks.auth.firebaseUser,
      'PRAYER_REMINDER',
      true,
    ));
    await waitFor(() => expect(screen.queryByText('Kaydediliyor…')).not.toBeInTheDocument());
    expect(prayer).toBeChecked();
  });

  it('rolls back the optimistic value when the final save fails', async () => {
    mocks.setPreference.mockRejectedValueOnce(new Error('failed'));
    render(<NotificationSettings />);
    const dhikr = await screen.findByRole('switch', { name: 'Zikir hatırlatmaları' });
    fireEvent.click(dhikr);
    expect(dhikr).not.toBeChecked();
    expect(await screen.findByRole('alert')).toHaveTextContent('Bildirim tercihi kaydedilemedi.');
    expect(dhikr).toBeChecked();
  });

  it('serializes rapid changes and preserves the latest intent', async () => {
    let finishFirst!: (value: { type: string; enabled: boolean }) => void;
    const first = new Promise<{ type: string; enabled: boolean }>((resolve) => { finishFirst = resolve; });
    mocks.setPreference.mockReturnValueOnce(first).mockResolvedValueOnce({ type: 'DHIKR_REMINDER', enabled: true });
    render(<NotificationSettings />);
    const dhikr = await screen.findByRole('switch', { name: 'Zikir hatırlatmaları' });
    fireEvent.click(dhikr);
    fireEvent.click(dhikr);
    expect(dhikr).toBeChecked();
    expect(mocks.setPreference).toHaveBeenCalledTimes(1);
    finishFirst({ type: 'DHIKR_REMINDER', enabled: false });
    await waitFor(() => expect(mocks.setPreference).toHaveBeenCalledTimes(2));
    expect(mocks.setPreference).toHaveBeenNthCalledWith(2, mocks.auth.firebaseUser, 'DHIKR_REMINDER', true);
    await waitFor(() => expect(screen.queryByText('Kaydediliyor…')).not.toBeInTheDocument());
    expect(dhikr).toBeChecked();
  });

  it('shows safe rate-limit feedback and restores confirmed state', async () => {
    mocks.setPreference.mockRejectedValueOnce(new ApiClientError(429, 'limited'));
    render(<NotificationSettings />);
    const prayer = await screen.findByRole('switch', { name: 'Namaz vakti hatırlatmaları' });
    fireEvent.click(prayer);
    expect(await screen.findByRole('alert')).toHaveTextContent('Çok fazla değişiklik yapıldı.');
    expect(prayer).not.toBeChecked();
  });

  it('isolates each preference queue and rollback state', async () => {
    mocks.setPreference.mockImplementation(async (_user, type, enabled) => {
      if (type === 'DHIKR_REMINDER') throw new Error('failed');
      return { type, enabled };
    });
    render(<NotificationSettings />);
    const dhikr = await screen.findByRole('switch', { name: 'Zikir hatırlatmaları' });
    const prayer = screen.getByRole('switch', { name: 'Namaz vakti hatırlatmaları' });
    fireEvent.click(dhikr);
    fireEvent.click(prayer);
    await waitFor(() => expect(mocks.setPreference).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(dhikr).toBeChecked());
    expect(prayer).toBeChecked();
    expect(screen.getByRole('alert')).toHaveTextContent('Bildirim tercihi kaydedilemedi.');
  });

  it('retries an isolated load failure', async () => {
    mocks.preferences.mockRejectedValueOnce(new Error('failed')).mockResolvedValueOnce(preferences);
    render(<NotificationSettings />);
    fireEvent.click(await screen.findByRole('button', { name: 'Tekrar Dene' }));
    expect(await screen.findByRole('switch', { name: 'Zikir hatırlatmaları' })).toBeChecked();
  });

  it('preserves lazy guest behavior and does not call the API while unauthenticated', () => {
    Object.assign(mocks.auth, { status: 'unauthenticated', firebaseUser: null });
    render(<NotificationSettings />);
    expect(screen.getByRole('link', { name: /Misafir Olarak Devam Et/ })).toHaveAttribute(
      'href',
      '/login?returnTo=%2Fsettings',
    );
    expect(mocks.preferences).not.toHaveBeenCalled();
  });
});
