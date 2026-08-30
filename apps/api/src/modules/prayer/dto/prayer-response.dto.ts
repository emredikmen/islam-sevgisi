import { ApiProperty } from '@nestjs/swagger';
export class PrayerLocationResponseDto{@ApiProperty()latitude!:number;@ApiProperty()longitude!:number;}
export class PrayerClockTimesResponseDto{@ApiProperty()imsak!:string;@ApiProperty()sunrise!:string;@ApiProperty()dhuhr!:string;@ApiProperty()asr!:string;@ApiProperty()maghrib!:string;@ApiProperty()isha!:string;}
export class PrayerProviderResponseDto{@ApiProperty()code!:string;@ApiProperty()name!:string;@ApiProperty()sourceUrl!:string;}
export class DailyPrayerTimesResponseDto{@ApiProperty()date!:string;@ApiProperty()timezone!:string;@ApiProperty({type:PrayerLocationResponseDto})location!:PrayerLocationResponseDto;@ApiProperty({type:PrayerClockTimesResponseDto})times!:PrayerClockTimesResponseDto;@ApiProperty({type:PrayerProviderResponseDto})provider!:PrayerProviderResponseDto;}
export class PrayerTimesRangeResponseDto{@ApiProperty({type:[DailyPrayerTimesResponseDto]})items!:DailyPrayerTimesResponseDto[];@ApiProperty({type:PrayerProviderResponseDto})provider!:PrayerProviderResponseDto;}
export class QiblaResponseDto{@ApiProperty()latitude!:number;@ApiProperty()longitude!:number;@ApiProperty({minimum:0,maximum:360})bearingDegrees!:number;}
export class PrayerLocationItemDto{@ApiProperty()id!:string;@ApiProperty()name!:string;}
export class PrayerLocationListDto{@ApiProperty({type:[PrayerLocationItemDto]})items!:PrayerLocationItemDto[];}
export class DistrictPrayerDayResponseDto{@ApiProperty()date!:string;@ApiProperty({type:PrayerClockTimesResponseDto})times!:PrayerClockTimesResponseDto;@ApiProperty({type:PrayerProviderResponseDto})provider!:PrayerProviderResponseDto;}
export class DistrictPrayerRangeResponseDto{@ApiProperty({type:[DistrictPrayerDayResponseDto]})items!:DistrictPrayerDayResponseDto[];@ApiProperty({type:PrayerProviderResponseDto})provider!:PrayerProviderResponseDto;}
