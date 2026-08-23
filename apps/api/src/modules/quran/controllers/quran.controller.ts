import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiNoContentResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CurrentIdentity } from '../../auth/current-identity.decorator';
import { FirebaseAuthGuard } from '../../auth/firebase-auth.guard';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { QuranBookmarkQueryDto, QuranLocationDto, QuranSurahParamDto, TranslationQueryDto, UpdateQuranProgressDto } from '../dto/quran.dto';
import { QuranAyahDetailDto, QuranBookmarkListDto, QuranProgressDto, QuranProgressResponseDto, QuranSurahDetailDto, QuranSurahSummaryDto, QuranTranslationListDto } from '../dto/quran-response.dto';
import { QuranService } from '../services/quran.service';

@ApiTags('quran') @ApiBearerAuth('firebase-auth') @UseGuards(FirebaseAuthGuard) @Controller({ path: 'quran', version: '1' })
export class QuranController {
  constructor(private readonly service: QuranService) {}
  @Get('surahs') @ApiOkResponse({ type: [QuranSurahSummaryDto] }) list(@CurrentIdentity() i: AuthenticatedIdentity) { return this.service.listSurahs(i); }
  @Get('translations') @ApiOkResponse({ type: QuranTranslationListDto }) translations(@CurrentIdentity() i: AuthenticatedIdentity) { return this.service.listTranslations(i); }
  @Get('surahs/:surahNumber') @ApiOkResponse({ type: QuranSurahDetailDto }) surah(@CurrentIdentity() i: AuthenticatedIdentity, @Param() p: QuranSurahParamDto, @Query() q: TranslationQueryDto) { return this.service.getSurah(i, p.surahNumber, q); }
  @Get('surahs/:surahNumber/ayahs/:ayahNumber') @ApiOkResponse({ type: QuranAyahDetailDto }) ayah(@CurrentIdentity() i: AuthenticatedIdentity, @Param() p: QuranLocationDto, @Query() q: TranslationQueryDto) { return this.service.getAyah(i, p.surahNumber, p.ayahNumber, q); }
  @Post('surahs/:surahNumber/ayahs/:ayahNumber/bookmark') @HttpCode(HttpStatus.NO_CONTENT) @ApiNoContentResponse() async bookmark(@CurrentIdentity() i: AuthenticatedIdentity, @Param() p: QuranLocationDto) { await this.service.addBookmark(i, p.surahNumber, p.ayahNumber); }
  @Delete('surahs/:surahNumber/ayahs/:ayahNumber/bookmark') @HttpCode(HttpStatus.NO_CONTENT) @ApiNoContentResponse() async unbookmark(@CurrentIdentity() i: AuthenticatedIdentity, @Param() p: QuranLocationDto) { await this.service.removeBookmark(i, p.surahNumber, p.ayahNumber); }
}

@ApiTags('me') @ApiBearerAuth('firebase-auth') @UseGuards(FirebaseAuthGuard) @Controller({ path: 'me/quran', version: '1' })
export class MeQuranController {
  constructor(private readonly service: QuranService) {}
  @Get('progress') @ApiOkResponse({ type: QuranProgressResponseDto }) progress(@CurrentIdentity() i: AuthenticatedIdentity) { return this.service.getProgress(i); }
  @Put('progress') @ApiOkResponse({ type: QuranProgressDto }) update(@CurrentIdentity() i: AuthenticatedIdentity, @Body() dto: UpdateQuranProgressDto) { return this.service.updateProgress(i, dto); }
  @Get('bookmarks') @ApiOkResponse({ type: QuranBookmarkListDto }) bookmarks(@CurrentIdentity() i: AuthenticatedIdentity, @Query() q: QuranBookmarkQueryDto) { return this.service.listBookmarks(i, q); }
}
