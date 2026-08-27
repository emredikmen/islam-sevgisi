export interface QuranSurahSummary {
  number: number; nameArabic: string; nameLatin: string; nameTurkish: string | null; ayahCount: number; revelationType: 'MECCAN' | 'MEDINAN'; revelationOrder: number | null;
}
export interface QuranTextSource {
  code: string; name: string; publisher: string | null; sourceUrl: string | null; licenseName: string | null; licenseUrl: string | null; version: string | null; attributionText: string | null;
}
export interface QuranAyah { number: number; globalNumber: number | null; arabicText: string; transliteration: string | null; translation: string | null }
export interface QuranSurahDetail extends QuranSurahSummary { arabicSource: QuranTextSource | null; translationSource: unknown | null; ayahs: QuranAyah[] }
