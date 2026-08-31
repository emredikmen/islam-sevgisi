import { quranApi } from './quran-api';
import { apiFetch } from '@/lib/api-client';
vi.mock('@/lib/api-client', () => ({ apiFetch: vi.fn(), ApiClientError: class extends Error { constructor(public readonly status: number) { super(); } } }));
const request = vi.mocked(apiFetch); const user = { uid: 'safe' } as never;

describe('quranApi', () => {
  beforeEach(() => request.mockReset().mockResolvedValue({}));
  it('uses exact authenticated reading endpoints', async () => {
    await quranApi.listSurahs(user); await quranApi.getSurah(user, 2, 'tr.yazir'); await quranApi.getTranslations(user);
    expect(request).toHaveBeenNthCalledWith(1, user, '/v1/quran/surahs');
    expect(request).toHaveBeenNthCalledWith(2, user, '/v1/quran/surahs/2?translation=tr.yazir');
    expect(request).toHaveBeenNthCalledWith(3, user, '/v1/quran/translations');
  });
  it('uses progress contracts without an actor id', async () => {
    await quranApi.getProgress(user); await quranApi.updateProgress(user, 2, 255);
    expect(request).toHaveBeenNthCalledWith(1, user, '/v1/me/quran/progress');
    expect(request).toHaveBeenNthCalledWith(2, user, '/v1/me/quran/progress', { method: 'PUT', body: JSON.stringify({ surahNumber: 2, ayahNumber: 255 }) });
  });
  it('uses cursor bookmarks and idempotent mutation routes', async () => {
    await quranApi.getBookmarks(user, 'next/value'); await quranApi.bookmarkAyah(user, 2, 255); await quranApi.unbookmarkAyah(user, 2, 255);
    expect(request).toHaveBeenNthCalledWith(1, user, '/v1/me/quran/bookmarks?limit=50&translation=tr.yazir&cursor=next%2Fvalue');
    expect(request).toHaveBeenNthCalledWith(2, user, '/v1/quran/surahs/2/ayahs/255/bookmark', { method: 'POST' });
    expect(request).toHaveBeenNthCalledWith(3, user, '/v1/quran/surahs/2/ayahs/255/bookmark', { method: 'DELETE' });
  });
  it('uses backend-approved reciter and audio routes', async () => {
    await quranApi.getReciters(user); await quranApi.getAudioTracks(user, 2);
    expect(request).toHaveBeenNthCalledWith(1, user, '/v1/quran/reciters');
    expect(request).toHaveBeenNthCalledWith(2, user, '/v1/quran/surahs/2/audio');
  });
});
