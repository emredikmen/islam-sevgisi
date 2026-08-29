export type NotificationType = 'DHIKR_REMINDER' | 'PRAYER_REMINDER';
export interface NotificationPreference { type: NotificationType; enabled: boolean }
export interface NotificationPreferenceList { items: NotificationPreference[] }
