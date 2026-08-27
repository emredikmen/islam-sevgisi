import type { User } from 'firebase/auth';
import { apiFetch } from '@/lib/api-client';
import type { QuranSurahDetail, QuranSurahSummary } from './types';

export const quranApi = {
  listSurahs: (user: User) => apiFetch<QuranSurahSummary[]>(user, '/v1/quran/surahs'),
  getSurah: (user: User, surahNumber: number) => apiFetch<QuranSurahDetail>(user, `/v1/quran/surahs/${surahNumber}`),
};
