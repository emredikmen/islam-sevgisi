import type { User } from 'firebase/auth';
import { apiFetch } from '@/lib/api-client';
import type { PrayerDay, PrayerRange, PrayerRangeRequest, PrayerRequest, QiblaResult, Coordinates } from './types';

function query(input: object): string {
  const params = new URLSearchParams();
  Object.entries(input).forEach(([key, value]) => params.set(key, String(value)));
  return params.toString();
}

export const prayerApi = {
  daily: (user: User, input: PrayerRequest) => apiFetch<PrayerDay>(user, `/v1/prayer-times?${query(input)}`),
  range: (user: User, input: PrayerRangeRequest) => apiFetch<PrayerRange>(user, `/v1/prayer-times/range?${query(input)}`),
  qibla: (user: User, input: Coordinates) => apiFetch<QiblaResult>(user, `/v1/qibla?${query(input)}`),
};
