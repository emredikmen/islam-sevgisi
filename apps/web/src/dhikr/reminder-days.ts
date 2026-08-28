import type { ReminderDay } from './types';

export const REMINDER_DAYS: ReminderDay[] = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
export const REMINDER_DAY_LABELS: Record<ReminderDay, string> = { MONDAY: 'Pzt', TUESDAY: 'Sal', WEDNESDAY: 'Çar', THURSDAY: 'Per', FRIDAY: 'Cum', SATURDAY: 'Cmt', SUNDAY: 'Paz' };
export function daysToMask(days: ReminderDay[]): number { return days.reduce((mask, day) => mask | (1 << REMINDER_DAYS.indexOf(day)), 0); }
export function maskToDays(mask: number): ReminderDay[] { return REMINDER_DAYS.filter((_day, index) => (mask & (1 << index)) !== 0); }
export function normalizedDays(days: ReminderDay[]): ReminderDay[] { return maskToDays(daysToMask(days)); }
