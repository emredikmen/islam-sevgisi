import { notificationApi } from './notification-api';

const request = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api-client', () => ({ apiFetch: request }));
const user = { getIdToken: vi.fn() } as never;

describe('notificationApi', () => {
  it('uses private preference contracts without actor or device data', async () => {
    request.mockResolvedValue({ items: [] });
    await notificationApi.preferences(user);
    await notificationApi.setPreference(user, 'DHIKR_REMINDER', true);
    expect(request).toHaveBeenNthCalledWith(1, user, '/v1/me/notification-preferences');
    expect(request).toHaveBeenNthCalledWith(2, user, '/v1/me/notification-preferences/DHIKR_REMINDER', { method: 'PUT', body: JSON.stringify({ enabled: true }) });
    expect(JSON.stringify(request.mock.calls)).not.toMatch(/userId|firebase|pushToken|deviceToken/i);
  });
});
