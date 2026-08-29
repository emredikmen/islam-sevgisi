import { apiFetch } from '@/lib/api-client';
import { hadithApi } from './hadith-api';

vi.mock('@/lib/api-client', () => ({ apiFetch: vi.fn() }));
const request = vi.mocked(apiFetch); const user = { uid: 'safe' } as never;

describe('hadithApi', () => {
  beforeEach(() => request.mockReset().mockResolvedValue(undefined as never));
  it('uses exact read and private bookmark-list contracts without actor ID', async () => {
    await hadithApi.collections(user); await hadithApi.books(user, 'collection-one'); await hadithApi.list(user, 'collection-one', { bookCode: 'book-one', topicCode: 'topic-one', originalSource: 'ar-one', translationSource: 'tr-one', cursor: 'cursor', limit: 20 }); await hadithApi.detail(user, 'collection-one', 'ref.1', { originalSource: 'ar-one', translationSource: 'tr-one' }); await hadithApi.translations(user); await hadithApi.topics(user); await hadithApi.bookmarks(user, { originalSource: 'ar-one', translationSource: 'tr-one' });
    expect(request).toHaveBeenNthCalledWith(1, user, '/v1/hadith/collections');
    expect(request).toHaveBeenNthCalledWith(2, user, '/v1/hadith/collections/collection-one/books');
    expect(request).toHaveBeenNthCalledWith(3, user, '/v1/hadith/collections/collection-one/hadiths?bookCode=book-one&topicCode=topic-one&originalSource=ar-one&translationSource=tr-one&cursor=cursor&limit=20');
    expect(request).toHaveBeenNthCalledWith(4, user, '/v1/hadith/collections/collection-one/hadiths/ref.1?originalSource=ar-one&translationSource=tr-one');
    expect(request).toHaveBeenNthCalledWith(7, user, '/v1/me/hadith/bookmarks?originalSource=ar-one&translationSource=tr-one');
    expect(request.mock.calls.flat().join('')).not.toMatch(/actor|userId/i);
  });
  it('does not expose unsafe bookmark mutations while Hadith ID is absent from response DTOs', () => { expect(hadithApi).not.toHaveProperty('bookmark'); expect(hadithApi).not.toHaveProperty('unbookmark'); });
});
