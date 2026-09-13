import { AccountType, DhikrKind, PostMediaType } from '@islam-sevgisi/shared';

export enum SearchType { USERS = 'USERS', POSTS = 'POSTS', QURAN = 'QURAN', DHIKR = 'DHIKR', HADITH = 'HADITH' }
export const SEARCH_TYPES = Object.values(SearchType);
export interface UserSearchRow { username: string; displayName: string; avatarUrl: string | null; accountType: AccountType }
export interface PostSearchRow { id: string; content: string; createdAt: Date; username: string; displayName: string; avatarUrl: string | null; accountType: AccountType; likeCount: string; commentCount: string; isLiked: boolean; isBookmarked: boolean }
export interface MediaSearchRow { id: string; postId: string; mediaType: PostMediaType; storageKey: string; mimeType: string; width: number | null; height: number | null; durationMs: number | null; sortOrder: number }
export interface QuranSearchRow { kind: 'SURAH' | 'AYAH'; surahNumber: number; nameArabic: string | null; nameLatin: string | null; nameTurkish: string | null; ayahCount: number | null; ayahNumber: number | null; arabicText: string | null; translation: string | null }
export interface DhikrSearchRow { id: string; code: string; kind: DhikrKind; title: string; arabicText: string | null; transliteration: string | null; meaning: string | null }
export interface HadithSearchRow { collectionCode: string; collectionName: string; bookCode: string | null; bookTitle: string | null; referenceKey: string; displayReference: string }
