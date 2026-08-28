export type DhikrKind = 'PREDEFINED' | 'CUSTOM';
export interface DhikrSource { code: string; name: string; sourceType: string; reference: string | null; sourceUrl: string | null; attributionText: string | null }
export interface DhikrItem { id: string; kind: DhikrKind; title: string; arabicText: string | null; transliteration: string | null; meaning: string | null; targetCount: number | null; currentCount: number; lifetimeCount: number; isGoalCompleted: boolean; lastCountedAt: string | null; source: DhikrSource | null }
export interface DhikrList { items: DhikrItem[] }
export interface DhikrState { dhikrId: string; currentCount: number; lifetimeCount: number; targetCount: number | null; isGoalCompleted: boolean; lastCountedAt: string | null }
export interface CustomDhikrInput { title: string; arabicText?: string | null; transliteration?: string | null; meaning?: string | null }
export interface DhikrRoutineSummary { code: string; title: string; itemCount: number; totalRepetitions: number; source: DhikrSource }
export interface DhikrRoutineItem { position: number; repeatCount: number; dhikr: Pick<DhikrItem, 'id' | 'kind' | 'title' | 'arabicText' | 'transliteration' | 'meaning'> & { code: string; source: DhikrSource } }
export interface DhikrRoutineDetail extends DhikrRoutineSummary { items: DhikrRoutineItem[] }
export interface DhikrRoutineList { items: DhikrRoutineSummary[] }
export type ReminderDay = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';
export interface DhikrReminder { id: string; dhikr: { id: string; code: string | null; kind: DhikrKind; title: string }; time: string; timezone: string; daysOfWeek: ReminderDay[]; enabled: boolean }
export interface DhikrReminderInput { dhikrId: string; time: string; timezone: string; daysOfWeek: ReminderDay[]; enabled: boolean }
export interface DhikrReminderList { items: DhikrReminder[] }
