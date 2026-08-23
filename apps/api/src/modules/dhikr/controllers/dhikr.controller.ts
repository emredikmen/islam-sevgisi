import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentIdentity } from '../../auth/current-identity.decorator';
import { FirebaseAuthGuard } from '../../auth/firebase-auth.guard';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { CountDhikrDto, CreateCustomDhikrDto, DhikrIdParamDto, SetDhikrGoalDto, UpdateCustomDhikrDto } from '../dto/dhikr.dto';
import { DhikrItemResponseDto, DhikrListResponseDto, DhikrProgressResponseDto } from '../dto/dhikr-response.dto';
import { DhikrService } from '../services/dhikr.service';

@ApiTags('dhikr') @ApiBearerAuth('firebase-auth') @UseGuards(FirebaseAuthGuard) @Controller({ path: 'dhikrs', version: '1' })
export class DhikrController {
  constructor(private readonly service: DhikrService) {}
  @Get() @ApiOperation({ summary: 'List active predefined dhikr for active guest or registered users' }) @ApiOkResponse({ type: DhikrListResponseDto }) list(@CurrentIdentity() identity: AuthenticatedIdentity) { return this.service.listPredefined(identity); }
}

@ApiTags('me/dhikr') @ApiBearerAuth('firebase-auth') @UseGuards(FirebaseAuthGuard) @Controller({ path: 'me/dhikrs', version: '1' })
export class MeDhikrController {
  constructor(private readonly service: DhikrService) {}
  @Get() @ApiOperation({ summary: 'List personalized dhikr for active guest or registered users' }) @ApiOkResponse({ type: DhikrListResponseDto }) list(@CurrentIdentity() i: AuthenticatedIdentity) { return this.service.listPersonalized(i); }
  @Post() @ApiCreatedResponse({ type: DhikrItemResponseDto }) create(@CurrentIdentity() i: AuthenticatedIdentity, @Body() dto: CreateCustomDhikrDto) { return this.service.create(i, dto); }
  @Patch(':dhikrId') @ApiOkResponse({ type: DhikrItemResponseDto }) update(@CurrentIdentity() i: AuthenticatedIdentity, @Param() p: DhikrIdParamDto, @Body() dto: UpdateCustomDhikrDto) { return this.service.update(i, p.dhikrId, dto); }
  @Delete(':dhikrId') @HttpCode(HttpStatus.NO_CONTENT) @ApiNoContentResponse() async delete(@CurrentIdentity() i: AuthenticatedIdentity, @Param() p: DhikrIdParamDto) { await this.service.delete(i, p.dhikrId); }
  @Put(':dhikrId/goal') @ApiOkResponse({ type: DhikrProgressResponseDto }) goal(@CurrentIdentity() i: AuthenticatedIdentity, @Param() p: DhikrIdParamDto, @Body() dto: SetDhikrGoalDto) { return this.service.setGoal(i, p.dhikrId, dto); }
  @Delete(':dhikrId/goal') @HttpCode(HttpStatus.NO_CONTENT) @ApiNoContentResponse() async removeGoal(@CurrentIdentity() i: AuthenticatedIdentity, @Param() p: DhikrIdParamDto) { await this.service.removeGoal(i, p.dhikrId); }
  @Post(':dhikrId/count') @HttpCode(HttpStatus.OK) @ApiOkResponse({ type: DhikrProgressResponseDto }) count(@CurrentIdentity() i: AuthenticatedIdentity, @Param() p: DhikrIdParamDto, @Body() dto: CountDhikrDto) { return this.service.count(i, p.dhikrId, dto); }
  @Post(':dhikrId/reset') @HttpCode(HttpStatus.OK) @ApiOkResponse({ type: DhikrProgressResponseDto }) reset(@CurrentIdentity() i: AuthenticatedIdentity, @Param() p: DhikrIdParamDto) { return this.service.reset(i, p.dhikrId); }
}
