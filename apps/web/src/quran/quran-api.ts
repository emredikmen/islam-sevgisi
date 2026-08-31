import type { User } from 'firebase/auth';
import { ApiClientError, apiFetch } from '@/lib/api-client';
import type { QuranAudioTrackList, QuranBookmarkList, QuranProgress, QuranProgressResponse, QuranReciterList, QuranSurahDetail, QuranSurahSummary, QuranTranslationList } from './types';

export const YAZIR_TRANSLATION_CODE = 'tr.yazir';

export const quranApi = {
  listSurahs: (user: User) => apiFetch<QuranSurahSummary[]>(user, '/v1/quran/surahs'),
  getSurah: async (user: User, surahNumber: number, translation?: string) => {
    try { return await apiFetch<QuranSurahDetail>(user, `/v1/quran/surahs/${surahNumber}${translation ? `?translation=${encodeURIComponent(translation)}` : ''}`); }
    catch (error) {
      if (translation && error instanceof ApiClientError && error.status === 400) return apiFetch<QuranSurahDetail>(user, `/v1/quran/surahs/${surahNumber}`);
      throw error;
    }
  },
  getTranslations: (user: User) => apiFetch<QuranTranslationList>(user, '/v1/quran/translations'),
  getProgress: (user: User) => apiFetch<QuranProgressResponse>(user, '/v1/me/quran/progress'),
  updateProgress: (user: User, surahNumber: number, ayahNumber: number) => apiFetch<QuranProgress>(user, '/v1/me/quran/progress', { method: 'PUT', body: JSON.stringify({ surahNumber, ayahNumber }) }),
  getBookmarks: (user: User, cursor?: string) => apiFetch<QuranBookmarkList>(user, `/v1/me/quran/bookmarks?limit=50&translation=${encodeURIComponent(YAZIR_TRANSLATION_CODE)}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`),
  bookmarkAyah: (user: User, surahNumber: number, ayahNumber: number) => apiFetch<void>(user, `/v1/quran/surahs/${surahNumber}/ayahs/${ayahNumber}/bookmark`, { method: 'POST' }),
  unbookmarkAyah: (user: User, surahNumber: number, ayahNumber: number) => apiFetch<void>(user, `/v1/quran/surahs/${surahNumber}/ayahs/${ayahNumber}/bookmark`, { method: 'DELETE' }),
  getReciters: (user: User) => apiFetch<QuranReciterList>(user, '/v1/quran/reciters'),
  getAudioTracks: (user: User, surahNumber: number) => apiFetch<QuranAudioTrackList>(user, `/v1/quran/surahs/${surahNumber}/audio`),
};
