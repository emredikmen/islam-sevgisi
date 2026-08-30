import type { User } from 'firebase/auth';
import { apiFetch } from '@/lib/api-client';
import type { PrayerDay, PrayerRange, PrayerRangeRequest, PrayerRequest, QiblaResult, Coordinates, DistrictPrayerRangeRequest, DistrictPrayerRequest, PrayerLocationList } from './types';

function query(input: object): string {
  const params = new URLSearchParams();
  Object.entries(input).forEach(([key, value]) => params.set(key, String(value)));
  return params.toString();
}

export const prayerApi = {
  daily: (user: User, input: PrayerRequest) => apiFetch<PrayerDay>(user, `/v1/prayer-times?${query(input)}`),
  range: (user: User, input: PrayerRangeRequest) => apiFetch<PrayerRange>(user, `/v1/prayer-times/range?${query(input)}`),
  qibla: (user: User, input: Coordinates) => apiFetch<QiblaResult>(user, `/v1/qibla?${query(input)}`),
  countries: (user: User) => apiFetch<PrayerLocationList>(user, '/v1/prayer-times/countries'),
  cities: (user: User, countryId: string) => apiFetch<PrayerLocationList>(user, `/v1/prayer-times/cities?${query({ countryId })}`),
  districts: (user: User, cityId: string) => apiFetch<PrayerLocationList>(user, `/v1/prayer-times/districts?${query({ cityId })}`),
  districtDaily: (user: User, input: DistrictPrayerRequest) => apiFetch<PrayerDay>(user, `/v1/prayer-times/district/daily?${query(input)}`),
  districtRange: (user: User, input: DistrictPrayerRangeRequest) => apiFetch<PrayerRange>(user, `/v1/prayer-times/district/range?${query(input)}`),
};
