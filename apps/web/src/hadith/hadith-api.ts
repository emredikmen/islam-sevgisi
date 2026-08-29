import type { User } from 'firebase/auth';
import { apiFetch } from '@/lib/api-client';
import type { HadithBook, HadithCollection, HadithListQuery, HadithPage, HadithRecord, HadithTopic, HadithTranslationSource } from './types';

function suffix(query: HadithListQuery = {}): string {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => { if (value !== undefined && value !== '') params.set(key, String(value)); });
  const value = params.toString(); return value ? `?${value}` : '';
}

export const hadithApi = {
  collections: (user: User) => apiFetch<{ items: HadithCollection[] }>(user, '/v1/hadith/collections'),
  books: (user: User, collectionCode: string) => apiFetch<{ items: HadithBook[] }>(user, `/v1/hadith/collections/${collectionCode}/books`),
  list: (user: User, collectionCode: string, query: HadithListQuery = {}) => apiFetch<HadithPage>(user, `/v1/hadith/collections/${collectionCode}/hadiths${suffix(query)}`),
  detail: (user: User, collectionCode: string, referenceKey: string, query: Pick<HadithListQuery, 'originalSource' | 'translationSource'> = {}) => apiFetch<HadithRecord>(user, `/v1/hadith/collections/${collectionCode}/hadiths/${referenceKey}${suffix(query)}`),
  translations: (user: User) => apiFetch<{ items: HadithTranslationSource[] }>(user, '/v1/hadith/translations'),
  topics: (user: User) => apiFetch<{ items: HadithTopic[] }>(user, '/v1/hadith/topics'),
  bookmarks: (user: User, query: Pick<HadithListQuery, 'originalSource' | 'translationSource' | 'cursor' | 'limit'> = {}) => apiFetch<HadithPage>(user, `/v1/me/hadith/bookmarks${suffix(query)}`),
};
