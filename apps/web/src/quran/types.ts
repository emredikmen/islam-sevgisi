export interface QuranSurahSummary {
  number: number; nameArabic: string; nameLatin: string; nameTurkish: string | null; ayahCount: number; revelationType: 'MECCAN' | 'MEDINAN'; revelationOrder: number | null;
}
export interface QuranTextSource {
  code: string; name: string; publisher: string | null; sourceUrl: string | null; licenseName: string | null; licenseUrl: string | null; version: string | null; attributionText: string | null;
}
export interface QuranTranslationSource {
  code: string; name: string; translator: string | null; languageCode: string; source: string | null; version: string | null; attributionText: string | null; isDefault: boolean;
}
export interface QuranAyah { number: number; globalNumber: number | null; arabicText: string; transliteration: string | null; translation: string | null }
export interface QuranSurahDetail extends QuranSurahSummary { arabicSource: QuranTextSource | null; translationSource: QuranTranslationSource | null; ayahs: QuranAyah[] }
export interface QuranProgress { surahNumber: number; ayahNumber: number; updatedAt: string }
export interface QuranProgressResponse { progress: QuranProgress | null }
export interface QuranBookmark { surahNumber: number; surahNameLatin: string; ayahNumber: number; arabicText: string; transliteration: string | null; translation: string | null; createdAt: string }
export interface QuranBookmarkList { items: QuranBookmark[]; nextCursor: string | null; translationSource: QuranTranslationSource | null }
export interface QuranTranslationList { items: QuranTranslationSource[] }
export interface QuranReciter { code: string; displayName: string; nameArabic: string | null; countryCode: string | null }
export interface QuranAudioSource { code: string; name: string; provider: string | null; sourceUrl: string | null; licenseName: string | null; licenseUrl: string | null; version: string | null; attributionText: string | null }
export interface QuranAudioTrack { reciter: QuranReciter; mimeType: string; durationMs: number | null; playbackUrl: string; source: QuranAudioSource }
export interface QuranReciterList { items: QuranReciter[] }
export interface QuranAudioTrackList { surahNumber: number; items: QuranAudioTrack[] }
