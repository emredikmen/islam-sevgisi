import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiForbiddenResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentIdentity } from '../../auth/current-identity.decorator';
import { FirebaseAuthGuard } from '../../auth/firebase-auth.guard';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { ModerationRoleGuard } from '../authorization/moderation-role.guard';
import { RequireRoles } from '../authorization/require-roles.decorator';
import { AuditQueryDto, ModerationActionDto, ModerationNoteDto, ModerationReportQueryDto, PostIdParamDto, ReportIdParamDto, UsernameParamDto } from '../dto/moderation.dto';
import { AuthorizationRole } from '../moderation.types';
import { ModerationService } from '../services/moderation.service';

@ApiTags('moderation') @ApiBearerAuth('firebase-auth') @UseGuards(FirebaseAuthGuard,ModerationRoleGuard) @RequireRoles(AuthorizationRole.MODERATOR,AuthorizationRole.ADMIN) @ApiForbiddenResponse({description:'Database-backed moderation role required'}) @Controller({path:'moderation',version:'1'})
export class ModerationController {
  constructor(private readonly service:ModerationService){}
  @Get('reports') @ApiOperation({summary:'List the moderation report queue'}) @ApiOkResponse() reports(@CurrentIdentity() i:AuthenticatedIdentity,@Query() q:ModerationReportQueryDto){return this.service.reports(i,q);}
  @Get('reports/:reportId') @ApiOkResponse() report(@CurrentIdentity() i:AuthenticatedIdentity,@Param() p:ReportIdParamDto){return this.service.report(i,p.reportId);}
  @Post('reports/:reportId/claim') @ApiOkResponse() claim(@CurrentIdentity() i:AuthenticatedIdentity,@Param() p:ReportIdParamDto){return this.service.claim(i,p.reportId);}
  @Post('reports/:reportId/release') @HttpCode(HttpStatus.NO_CONTENT) @ApiNoContentResponse() release(@CurrentIdentity() i:AuthenticatedIdentity,@Param() p:ReportIdParamDto){return this.service.release(i,p.reportId);}
  @Post('reports/:reportId/resolve') @ApiOkResponse() resolve(@CurrentIdentity() i:AuthenticatedIdentity,@Param() p:ReportIdParamDto,@Body() d:ModerationNoteDto){return this.service.resolve(i,p.reportId,d);}
  @Post('reports/:reportId/reject') @ApiOkResponse() reject(@CurrentIdentity() i:AuthenticatedIdentity,@Param() p:ReportIdParamDto,@Body() d:ModerationNoteDto){return this.service.reject(i,p.reportId,d);}
  @Post('posts/:postId/remove') @HttpCode(HttpStatus.NO_CONTENT) @ApiNoContentResponse() removePost(@CurrentIdentity() i:AuthenticatedIdentity,@Param() p:PostIdParamDto,@Body() d:ModerationActionDto){return this.service.removePost(i,p.postId,d);}
  @Post('posts/:postId/restore') @HttpCode(HttpStatus.NO_CONTENT) @ApiNoContentResponse() restorePost(@CurrentIdentity() i:AuthenticatedIdentity,@Param() p:PostIdParamDto,@Body() d:ModerationActionDto){return this.service.restorePost(i,p.postId,d);}
  @Post('users/:username/suspend') @HttpCode(HttpStatus.NO_CONTENT) @ApiNoContentResponse() suspendUser(@CurrentIdentity() i:AuthenticatedIdentity,@Param() p:UsernameParamDto,@Body() d:ModerationActionDto){return this.service.suspendUser(i,p.username,d);}
  @Post('users/:username/reactivate') @HttpCode(HttpStatus.NO_CONTENT) @ApiNoContentResponse() reactivateUser(@CurrentIdentity() i:AuthenticatedIdentity,@Param() p:UsernameParamDto,@Body() d:ModerationActionDto){return this.service.reactivateUser(i,p.username,d);}
}

@ApiTags('moderation') @ApiBearerAuth('firebase-auth') @UseGuards(FirebaseAuthGuard,ModerationRoleGuard) @RequireRoles(AuthorizationRole.ADMIN) @Controller({path:'moderation/audit-logs',version:'1'})
export class ModerationAuditController {constructor(private readonly service:ModerationService){} @Get() @ApiOperation({summary:'List append-only moderation audit records (ADMIN only)'}) @ApiOkResponse() list(@CurrentIdentity() i:AuthenticatedIdentity,@Query() q:AuditQueryDto){return this.service.audit(i,q);}}
