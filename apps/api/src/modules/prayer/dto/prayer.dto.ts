import { Type } from 'class-transformer';import { IsNumber,IsString,Matches,Max,Min } from 'class-validator';
export class CoordinatesQueryDto{@Type(()=>Number)@IsNumber({allowNaN:false,allowInfinity:false})@Min(-90)@Max(90)latitude!:number;@Type(()=>Number)@IsNumber({allowNaN:false,allowInfinity:false})@Min(-180)@Max(180)longitude!:number;}
export class DailyPrayerTimesQueryDto extends CoordinatesQueryDto{@IsString()@Matches(/^\d{4}-\d{2}-\d{2}$/u)date!:string;@IsString()timezone!:string;}
export class PrayerTimesRangeQueryDto extends CoordinatesQueryDto{@IsString()@Matches(/^\d{4}-\d{2}-\d{2}$/u)startDate!:string;@IsString()@Matches(/^\d{4}-\d{2}-\d{2}$/u)endDate!:string;@IsString()timezone!:string;}
export class CountryIdQueryDto{@IsString()@Matches(/^\d+$/u)countryId!:string;}
export class CityIdQueryDto{@IsString()@Matches(/^\d+$/u)cityId!:string;}
export class DistrictDailyQueryDto{@IsString()@Matches(/^\d+$/u)districtId!:string;@IsString()@Matches(/^\d{4}-\d{2}-\d{2}$/u)date!:string;}
export class DistrictRangeQueryDto{@IsString()@Matches(/^\d+$/u)districtId!:string;@IsString()@Matches(/^\d{4}-\d{2}-\d{2}$/u)startDate!:string;@IsString()@Matches(/^\d{4}-\d{2}-\d{2}$/u)endDate!:string;}
