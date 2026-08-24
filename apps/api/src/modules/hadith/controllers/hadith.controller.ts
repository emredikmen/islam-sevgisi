import { Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiNoContentResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentIdentity } from '../../auth/current-identity.decorator';
import { FirebaseAuthGuard } from '../../auth/firebase-auth.guard';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { CollectionCodeParamDto, HadithBookmarkQueryDto, HadithIdParamDto, HadithListQueryDto, HadithReferenceParamDto, HadithSourceQueryDto } from '../dto/hadith.dto';
import { HadithBookListDto, HadithCollectionListDto, HadithDetailDto, HadithListDto, HadithTopicListDto, HadithTranslationSourceListDto } from '../dto/hadith-response.dto';
import { HadithService } from '../services/hadith.service';

@ApiTags('hadith') @ApiBearerAuth('firebase-auth') @UseGuards(FirebaseAuthGuard) @Controller({ path: 'hadith', version: '1' })
export class HadithController {
  constructor(private readonly service: HadithService) {}
  @Get('collections') @ApiOperation({ summary: 'List active canonical Hadith collections', description: 'Read-only for active guest and registered users.' }) @ApiOkResponse({ type: HadithCollectionListDto })
  collections(@CurrentIdentity() identity: AuthenticatedIdentity) { return this.service.collections(identity); }
  @Get('collections/:collectionCode/books') @ApiOkResponse({ type: HadithBookListDto }) @ApiNotFoundResponse({ description: 'Collection unavailable' })
  books(@CurrentIdentity() identity: AuthenticatedIdentity, @Param() params: CollectionCodeParamDto) { return this.service.books(identity, params.collectionCode); }
  @Get('collections/:collectionCode/hadiths') @ApiOperation({ summary: 'List source-aware Hadith bibliographic records', description: 'Original and translation text are returned only from explicitly selected or active default sources.' }) @ApiOkResponse({ type: HadithListDto }) @ApiBadRequestResponse({ description: 'Query, source, or cursor invalid' })
  list(@CurrentIdentity() identity: AuthenticatedIdentity, @Param() params: CollectionCodeParamDto, @Query() query: HadithListQueryDto) { return this.service.list(identity, params.collectionCode, query); }
  @Get('collections/:collectionCode/hadiths/:referenceKey') @ApiOperation({ summary: 'Get a source-aware Hadith record', description: 'Canonical content is read-only; missing source text remains null.' }) @ApiOkResponse({ type: HadithDetailDto })
  detail(@CurrentIdentity() identity: AuthenticatedIdentity, @Param() params: HadithReferenceParamDto, @Query() query: HadithSourceQueryDto) { return this.service.detail(identity, params.collectionCode, params.referenceKey, query); }
  @Get('translations') @ApiOkResponse({ type: HadithTranslationSourceListDto }) translations(@CurrentIdentity() identity: AuthenticatedIdentity) { return this.service.translations(identity); }
  @Get('topics') @ApiOkResponse({ type: HadithTopicListDto }) topics(@CurrentIdentity() identity: AuthenticatedIdentity) { return this.service.topics(identity); }
  @Post(':hadithId/bookmark') @HttpCode(HttpStatus.NO_CONTENT) @ApiNoContentResponse() async bookmark(@CurrentIdentity() identity: AuthenticatedIdentity, @Param() params: HadithIdParamDto) { await this.service.bookmark(identity, params.hadithId); }
  @Delete(':hadithId/bookmark') @HttpCode(HttpStatus.NO_CONTENT) @ApiNoContentResponse() async unbookmark(@CurrentIdentity() identity: AuthenticatedIdentity, @Param() params: HadithIdParamDto) { await this.service.unbookmark(identity, params.hadithId); }
}

@ApiTags('me') @ApiBearerAuth('firebase-auth') @UseGuards(FirebaseAuthGuard) @Controller({ path: 'me/hadith', version: '1' })
export class MeHadithController {
  constructor(private readonly service: HadithService) {}
  @Get('bookmarks') @ApiOperation({ summary: 'List the requester private Hadith bookmarks' }) @ApiOkResponse({ type: HadithListDto })
  bookmarks(@CurrentIdentity() identity: AuthenticatedIdentity, @Query() query: HadithBookmarkQueryDto) { return this.service.bookmarks(identity, query); }
}
