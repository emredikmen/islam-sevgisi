import type { User } from 'firebase/auth';
import { apiFetch } from '@/lib/api-client';
import type { QuranAudioTrackList, QuranBookmarkList, QuranProgress, QuranProgressResponse, QuranReciterList, QuranSurahDetail, QuranSurahSummary } from './types';

export const quranApi = {
  listSurahs: (user: User) => apiFetch<QuranSurahSummary[]>(user, '/v1/quran/surahs'),
  getSurah: (user: User, surahNumber: number) => apiFetch<QuranSurahDetail>(user, `/v1/quran/surahs/${surahNumber}`),
  getProgress: (user: User) => apiFetch<QuranProgressResponse>(user, '/v1/me/quran/progress'),
  updateProgress: (user: User, surahNumber: number, ayahNumber: number) => apiFetch<QuranProgress>(user, '/v1/me/quran/progress', { method: 'PUT', body: JSON.stringify({ surahNumber, ayahNumber }) }),
  getBookmarks: (user: User, cursor?: string) => apiFetch<QuranBookmarkList>(user, `/v1/me/quran/bookmarks?limit=50${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`),
  bookmarkAyah: (user: User, surahNumber: number, ayahNumber: number) => apiFetch<void>(user, `/v1/quran/surahs/${surahNumber}/ayahs/${ayahNumber}/bookmark`, { method: 'POST' }),
  unbookmarkAyah: (user: User, surahNumber: number, ayahNumber: number) => apiFetch<void>(user, `/v1/quran/surahs/${surahNumber}/ayahs/${ayahNumber}/bookmark`, { method: 'DELETE' }),
  getReciters: (user: User) => apiFetch<QuranReciterList>(user, '/v1/quran/reciters'),
  getAudioTracks: (user: User, surahNumber: number) => apiFetch<QuranAudioTrackList>(user, `/v1/quran/surahs/${surahNumber}/audio`),
};
