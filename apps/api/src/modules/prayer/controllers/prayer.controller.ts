import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiServiceUnavailableResponse, ApiTags } from '@nestjs/swagger';
import { CurrentIdentity } from '../../auth/current-identity.decorator';
import { FirebaseAuthGuard } from '../../auth/firebase-auth.guard';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { CityIdQueryDto, CoordinatesQueryDto, CountryIdQueryDto, DailyPrayerTimesQueryDto, DistrictDailyQueryDto, DistrictRangeQueryDto, PrayerTimesRangeQueryDto } from '../dto/prayer.dto';
import { DailyPrayerTimesResponseDto, DistrictPrayerDayResponseDto, DistrictPrayerRangeResponseDto, PrayerLocationListDto, PrayerTimesRangeResponseDto, QiblaResponseDto } from '../dto/prayer-response.dto';
import { PrayerTimesService } from '../services/prayer-times.service';
import { QiblaService } from '../services/qibla.service';
@ApiTags('prayer-times') @ApiBearerAuth('firebase-auth') @UseGuards(FirebaseAuthGuard) @Controller({ path: 'prayer-times', version: '1' })
export class PrayerTimesController {
  constructor(private readonly service: PrayerTimesService) {}
  @Get() @ApiOperation({ summary: 'Get coordinate-based daily prayer times when supported' }) @ApiOkResponse({ type: DailyPrayerTimesResponseDto }) daily(@CurrentIdentity() identity: AuthenticatedIdentity, @Query() query: DailyPrayerTimesQueryDto) { return this.service.daily(identity, query); }
  @Get('range') @ApiOperation({ summary: 'Get coordinate-based prayer time range when supported' }) @ApiOkResponse({ type: PrayerTimesRangeResponseDto }) range(@CurrentIdentity() identity: AuthenticatedIdentity, @Query() query: PrayerTimesRangeQueryDto) { return this.service.range(identity, query); }
  @Get('countries') @ApiOkResponse({ type: PrayerLocationListDto }) @ApiServiceUnavailableResponse({ description: 'Provider temporarily unavailable' }) countries(@CurrentIdentity() identity: AuthenticatedIdentity) { return this.service.countries(identity); }
  @Get('cities') @ApiOkResponse({ type: PrayerLocationListDto }) cities(@CurrentIdentity() identity: AuthenticatedIdentity, @Query() query: CountryIdQueryDto) { return this.service.cities(identity, query.countryId); }
  @Get('districts') @ApiOkResponse({ type: PrayerLocationListDto }) districts(@CurrentIdentity() identity: AuthenticatedIdentity, @Query() query: CityIdQueryDto) { return this.service.districts(identity, query.cityId); }
  @Get('district/daily') @ApiOkResponse({ type: DistrictPrayerDayResponseDto }) districtDaily(@CurrentIdentity() identity: AuthenticatedIdentity, @Query() query: DistrictDailyQueryDto) { return this.service.districtDaily(identity, query); }
  @Get('district/range') @ApiOkResponse({ type: DistrictPrayerRangeResponseDto }) districtRange(@CurrentIdentity() identity: AuthenticatedIdentity, @Query() query: DistrictRangeQueryDto) { return this.service.districtRange(identity, query); }
}
@ApiTags('qibla') @ApiBearerAuth('firebase-auth') @UseGuards(FirebaseAuthGuard) @Controller({ path: 'qibla', version: '1' })
export class QiblaController { constructor(private readonly service: QiblaService) {} @Get() @ApiOperation({ summary: 'Calculate deterministic great-circle Qibla bearing from coordinates' }) @ApiOkResponse({ type: QiblaResponseDto }) qibla(@Query() query: CoordinatesQueryDto, @CurrentIdentity() identity: AuthenticatedIdentity) { return this.service.calculate(identity, query.latitude, query.longitude); } }
