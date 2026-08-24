import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentIdentity } from '../../auth/current-identity.decorator';
import { FirebaseAuthGuard } from '../../auth/firebase-auth.guard';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { QuranAudioQueryDto } from '../dto/quran-audio.dto';
import { QuranReciterListDto, QuranSurahAudioListDto } from '../dto/quran-audio-response.dto';
import { QuranSurahParamDto } from '../dto/quran.dto';
import { QuranAudioService } from '../services/quran-audio.service';

@ApiTags('quran') @ApiBearerAuth('firebase-auth') @UseGuards(FirebaseAuthGuard) @Controller({ path: 'quran', version: '1' })
export class QuranAudioController {
  constructor(private readonly service: QuranAudioService) {}
  @Get('reciters') @ApiOperation({ summary: 'List active Quran reciters', description: 'Public spiritual content catalog for active guest and registered users; no production reciters are imported in Phase 10A.' }) @ApiOkResponse({ type: QuranReciterListDto })
  reciters(@CurrentIdentity() identity: AuthenticatedIdentity) { return this.service.reciters(identity); }
  @Get('surahs/:surahNumber/audio') @ApiOperation({ summary: 'List available surah-level audio tracks', description: 'Returns reviewed active tracks with source provenance and a public playback URL; canonical audio is read-only.' }) @ApiOkResponse({ type: QuranSurahAudioListDto }) @ApiBadRequestResponse({ description: 'Surah number or reciter code is invalid' }) @ApiNotFoundResponse({ description: 'Surah or explicit reciter is unavailable' })
  tracks(@CurrentIdentity() identity: AuthenticatedIdentity, @Param() params: QuranSurahParamDto, @Query() query: QuranAudioQueryDto) { return this.service.tracks(identity, params.surahNumber, query); }
}
