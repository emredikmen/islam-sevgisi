export interface HadithCollection { code: string; name: string; compiler: string | null }
export interface HadithBook { code: string; bookNumber: string | null; title: string }
export interface HadithSource { code: string; name: string; sourceUrl: string | null; version: string | null; attributionText: string | null }
export interface HadithTranslationSource extends HadithSource { translator: string | null; languageCode: string; licenseName: string | null; licenseUrl: string | null }
export interface HadithTopic { code: string; name: string }
export interface HadithText { text: string; source: HadithSource }
export interface HadithTranslation { text: string; source: HadithTranslationSource }
export interface HadithRecord { collection: HadithCollection; book: HadithBook | null; reference: string; referenceKey: string; original: HadithText | null; translation: HadithTranslation | null; topics: HadithTopic[]; isBookmarked: boolean }
export interface HadithPage { items: HadithRecord[]; nextCursor: string | null }
export interface HadithListQuery { bookCode?: string; topicCode?: string; originalSource?: string; translationSource?: string; cursor?: string; limit?: number }
