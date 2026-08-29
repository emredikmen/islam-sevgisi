import type { AccountType, PostMediaType } from '@/social/types';

export type SearchType = 'USERS' | 'POSTS' | 'QURAN' | 'DHIKR' | 'HADITH';
export const SEARCH_TYPES: SearchType[] = ['USERS', 'POSTS', 'QURAN', 'DHIKR', 'HADITH'];

export interface SearchUser { username: string; displayName: string; avatarUrl: string | null; accountType: AccountType }
export interface SearchPostMedia { id: string; mediaType: PostMediaType; url: string; mimeType: string; width: number | null; height: number | null; durationMs: number | null; sortOrder: number }
export interface SearchPost { id: string; content: string; author: SearchUser; media: SearchPostMedia[]; likeCount: number; isLiked: boolean; isBookmarked: boolean; createdAt: string }
export interface SearchQuran { kind: 'SURAH' | 'AYAH'; surahNumber: number; nameArabic: string | null; nameLatin: string | null; nameTurkish: string | null; ayahCount: number | null; ayahNumber: number | null; arabicText: string | null; translation: string | null }
export interface SearchDhikr { id: string; code: string; kind: 'PREDEFINED' | 'CUSTOM'; title: string; arabicText: string | null; transliteration: string | null; meaning: string | null }
export interface SearchHadith { collection: { code: string; name: string }; book: { code: string; title: string } | null; referenceKey: string; reference: string }
export interface SearchSection<T> { items: T[]; hasMore: boolean }
export interface SearchResponse { query: string; requestedTypes: SearchType[]; sections: { users?: SearchSection<SearchUser>; posts?: SearchSection<SearchPost>; quran?: SearchSection<SearchQuran>; dhikr?: SearchSection<SearchDhikr>; hadith?: SearchSection<SearchHadith> } }
