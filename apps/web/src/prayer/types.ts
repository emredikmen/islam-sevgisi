export interface Coordinates { latitude: number; longitude: number }
export interface PrayerClockTimes { imsak: string; sunrise: string; dhuhr: string; asr: string; maghrib: string; isha: string }
export interface PrayerProvider { code: string; name: string; sourceUrl: string }
export interface PrayerDay { date: string; timezone?: string; location?: Coordinates; times: PrayerClockTimes; provider: PrayerProvider }
export interface PrayerRange { items: PrayerDay[]; provider: PrayerProvider }
export interface QiblaResult extends Coordinates { bearingDegrees: number }
export interface PrayerRequest extends Coordinates { date: string; timezone: string }
export interface PrayerRangeRequest extends Coordinates { startDate: string; endDate: string; timezone: string }
export interface PrayerLocation { id: string; name: string }
export interface PrayerLocationList { items: PrayerLocation[] }
export interface DistrictPrayerRequest { districtId: string; date: string }
export interface DistrictPrayerRangeRequest { districtId: string; startDate: string; endDate: string }
export interface SavedPrayerLocation { country: PrayerLocation; city: PrayerLocation; district: PrayerLocation }
