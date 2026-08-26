import type { User } from 'firebase/auth';
import { socialApi } from './social-api';

const apiFetch = vi.fn();
vi.mock('@/lib/api-client', () => ({ apiFetch: (...args: unknown[]) => apiFetch(...args) }));
const user = { getIdToken: vi.fn() } as unknown as User;
const dto = { id: 'p1', content: 'hello', author: { username: 'user', displayName: 'User', avatarUrl: null, accountType: 'STANDARD' }, media: [], likeCount: 2, isLiked: false, isBookmarked: false, createdAt: '2026-08-26T12:00:00.000Z' };

describe('socialApi', () => {
  beforeEach(() => apiFetch.mockReset());
  it.each([['timeline', '/v1/feed?limit=20'], ['explore', '/v1/explore/posts?limit=20'], ['bookmarks', '/v1/me/bookmarks?limit=20']])('loads %s with the backend cursor contract', async (method, path) => { apiFetch.mockResolvedValue({ items: [dto], nextCursor: 'next' }); const page = await socialApi[method as 'timeline'](user); expect(apiFetch).toHaveBeenCalledWith(user, path); expect(page.items[0]?.id).toBe('p1'); });
  it('passes opaque cursors without decoding them', async () => { apiFetch.mockResolvedValue({ items: [], nextCursor: null }); await socialApi.timeline(user, 'opaque+/='); expect(apiFetch).toHaveBeenCalledWith(user, '/v1/feed?limit=20&cursor=opaque%2B%2F%3D'); });
  it('creates posts without a client user id', async () => { apiFetch.mockResolvedValue(dto); await socialApi.createPost(user, ' hello '); const body = JSON.parse(apiFetch.mock.calls[0][2].body as string); expect(body).toEqual({ content: 'hello' }); expect(body).not.toHaveProperty('userId'); });
  it.each([['like', 'POST', '/v1/posts/p1/like'], ['unlike', 'DELETE', '/v1/posts/p1/like'], ['bookmark', 'POST', '/v1/posts/p1/bookmark'], ['unbookmark', 'DELETE', '/v1/posts/p1/bookmark']])('%s uses the exact mutation contract', async (method, verb, path) => { apiFetch.mockResolvedValue(undefined); await socialApi[method as 'like'](user, 'p1'); expect(apiFetch).toHaveBeenCalledWith(user, path, { method: verb }); });
  it('uploads bytes directly to the presigned URL then completes', async () => { apiFetch.mockResolvedValueOnce({ uploadId: 'u1', uploadUrl: 'https://storage.example/signed', method: 'PUT', headers: { 'Content-Type': 'image/jpeg' } }).mockResolvedValueOnce({ status: 'READY' }); global.fetch = vi.fn().mockResolvedValue({ ok: true }); const file = new File(['image'], 'image.jpg', { type: 'image/jpeg' }); await expect(socialApi.uploadImage(user, file)).resolves.toBe('u1'); expect(fetch).toHaveBeenCalledWith('https://storage.example/signed', expect.objectContaining({ method: 'PUT', body: file })); expect(apiFetch).toHaveBeenLastCalledWith(user, '/v1/media/uploads/u1/complete', { method: 'POST' }); });
  it('aborts an upload after direct storage failure', async () => { apiFetch.mockResolvedValueOnce({ uploadId: 'u1', uploadUrl: 'https://storage.example/signed', method: 'PUT', headers: {} }).mockResolvedValueOnce(undefined); global.fetch = vi.fn().mockResolvedValue({ ok: false }); await expect(socialApi.uploadImage(user, new File(['x'], 'x.jpg', { type: 'image/jpeg' }))).rejects.toThrow(/yüklenemedi/); expect(apiFetch).toHaveBeenLastCalledWith(user, '/v1/media/uploads/u1', { method: 'DELETE' }); });
});
