import type { User } from 'firebase/auth';
import { apiFetch } from '@/lib/api-client';
import type { NotificationPreference, NotificationPreferenceList, NotificationType } from './types';

export const notificationApi = {
  preferences: (user: User) => apiFetch<NotificationPreferenceList>(user, '/v1/me/notification-preferences'),
  setPreference: (user: User, type: NotificationType, enabled: boolean) => apiFetch<NotificationPreference>(user, `/v1/me/notification-preferences/${type}`, { method: 'PUT', body: JSON.stringify({ enabled }) }),
};
