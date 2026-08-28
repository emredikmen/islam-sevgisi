import type { User } from 'firebase/auth';
import { apiFetch } from '@/lib/api-client';
import type { CustomDhikrInput, DhikrItem, DhikrList, DhikrReminder, DhikrReminderInput, DhikrReminderList, DhikrRoutineDetail, DhikrRoutineList, DhikrState } from './types';

export const dhikrApi = {
  predefined: (user: User) => apiFetch<DhikrList>(user, '/v1/dhikrs'),
  personalized: (user: User) => apiFetch<DhikrList>(user, '/v1/me/dhikrs'),
  createCustom: (user: User, input: CustomDhikrInput) => apiFetch<DhikrItem>(user, '/v1/me/dhikrs', { method: 'POST', body: JSON.stringify(input) }),
  updateCustom: (user: User, id: string, input: CustomDhikrInput) => apiFetch<DhikrItem>(user, `/v1/me/dhikrs/${id}`, { method: 'PATCH', body: JSON.stringify(input) }),
  deleteCustom: (user: User, id: string) => apiFetch<void>(user, `/v1/me/dhikrs/${id}`, { method: 'DELETE' }),
  setGoal: (user: User, id: string, targetCount: number) => apiFetch<DhikrState>(user, `/v1/me/dhikrs/${id}/goal`, { method: 'PUT', body: JSON.stringify({ targetCount }) }),
  removeGoal: (user: User, id: string) => apiFetch<void>(user, `/v1/me/dhikrs/${id}/goal`, { method: 'DELETE' }),
  count: (user: User, id: string, operationId: string, increment = 1) => apiFetch<DhikrState>(user, `/v1/me/dhikrs/${id}/count`, { method: 'POST', body: JSON.stringify({ operationId, increment }) }),
  reset: (user: User, id: string) => apiFetch<DhikrState>(user, `/v1/me/dhikrs/${id}/reset`, { method: 'POST' }),
  routines: (user: User) => apiFetch<DhikrRoutineList>(user, '/v1/dhikr-routines'),
  routine: (user: User, code: string) => apiFetch<DhikrRoutineDetail>(user, `/v1/dhikr-routines/${code}`),
  reminders: (user: User) => apiFetch<DhikrReminderList>(user, '/v1/me/dhikr-reminders'),
  createReminder: (user: User, input: DhikrReminderInput) => apiFetch<DhikrReminder>(user, '/v1/me/dhikr-reminders', { method: 'POST', body: JSON.stringify(input) }),
  updateReminder: (user: User, id: string, input: Partial<Omit<DhikrReminderInput, 'dhikrId'>>) => apiFetch<DhikrReminder>(user, `/v1/me/dhikr-reminders/${id}`, { method: 'PATCH', body: JSON.stringify(input) }),
  deleteReminder: (user: User, id: string) => apiFetch<void>(user, `/v1/me/dhikr-reminders/${id}`, { method: 'DELETE' }),
};
