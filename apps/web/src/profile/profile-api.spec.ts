import { profileApi } from './profile-api';
import { apiFetch } from '@/lib/api-client';

vi.mock('@/lib/api-client', () => ({ apiFetch: vi.fn() }));
const request = vi.mocked(apiFetch); const user = { uid: 'not-sent' } as never;

describe('profileApi', () => {
  beforeEach(() => { request.mockReset().mockResolvedValue(undefined); });
  it('encodes target usernames and preserves opaque list cursors', async () => { await profileApi.get(user, 'name/unsafe'); expect(request).toHaveBeenLastCalledWith(user, '/v1/users/name%2Funsafe'); await profileApi.followers(user, 'user', 'opaque+/='); expect(request).toHaveBeenLastCalledWith(user, '/v1/users/user/followers?limit=20&cursor=opaque%2B%2F%3D'); });
  it('loads only the current actor blocked-users endpoint with opaque cursors', async () => { await profileApi.blockedUsers(user, 'opaque+/='); expect(request).toHaveBeenLastCalledWith(user, '/v1/me/blocked-users?limit=20&cursor=opaque%2B%2F%3D'); });
  it.each([['follow', 'POST', '/v1/users/target/follow'], ['unfollow', 'DELETE', '/v1/users/target/follow'], ['block', 'POST', '/v1/users/target/block'], ['unblock', 'DELETE', '/v1/users/target/block']])('%s uses the exact backend mutation contract', async (method, verb, path) => { await profileApi[method as 'follow'](user, 'target'); expect(request).toHaveBeenLastCalledWith(user, path, { method: verb }); });
  it('reports a user with the exact moderation payload', async () => { await profileApi.reportUser(user, 'target', { reason: 'HARASSMENT', description: 'details' }); expect(request).toHaveBeenLastCalledWith(user, '/v1/users/target/report', { method: 'POST', body: JSON.stringify({ reason: 'HARASSMENT', description: 'details' }) }); });
});
