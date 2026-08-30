export interface PrayerProviderInfo{code:string;name:string;sourceUrl:string;}
export interface PrayerLocation { id: string; name: string; }
export interface DistrictPrayerDay { date: string; times: PrayerClockTimes; }
export interface PrayerTimesRequest{latitude:number;longitude:number;date:string;timezone:string;}
export interface PrayerTimesRangeRequest{latitude:number;longitude:number;startDate:string;endDate:string;timezone:string;}
export interface PrayerClockTimes{imsak:string;sunrise:string;dhuhr:string;asr:string;maghrib:string;isha:string;}
export interface NormalizedPrayerDay extends PrayerTimesRequest{times:PrayerClockTimes;}
export interface PrayerTimesProvider{getDailyTimes(request:PrayerTimesRequest):Promise<NormalizedPrayerDay>;getDateRangeTimes(request:PrayerTimesRangeRequest):Promise<NormalizedPrayerDay[]>;listCountries():Promise<PrayerLocation[]>;listCities(countryId:string):Promise<PrayerLocation[]>;listDistricts(cityId:string):Promise<PrayerLocation[]>;getDistrictTimes(districtId:string):Promise<DistrictPrayerDay[]>;getProviderInfo():PrayerProviderInfo;}
export const PRAYER_TIMES_PROVIDER=Symbol('PRAYER_TIMES_PROVIDER');
export class PrayerProviderUnavailableError extends Error{}
export class PrayerProviderNotConfiguredError extends Error{}
