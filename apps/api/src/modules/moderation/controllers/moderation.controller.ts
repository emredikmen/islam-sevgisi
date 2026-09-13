import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiForbiddenResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { CurrentIdentity } from '../../auth/current-identity.decorator';
import { FirebaseAuthGuard } from '../../auth/firebase-auth.guard';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { ModerationRoleGuard } from '../authorization/moderation-role.guard';
import { RequireRoles } from '../authorization/require-roles.decorator';
import { AuditQueryDto, ModerationActionDto, ModerationNoteDto, ModerationReportQueryDto, PostIdParamDto, ReportIdParamDto, UserIdParamDto, UsernameParamDto } from '../dto/moderation.dto';
import { ModerationReportListResponseDto, ModerationReportResponseDto } from '../dto/moderation-report-response.dto';
import { AuthorizationRole } from '../moderation.types';
import { ModerationAuthorizationService } from '../authorization/moderation-authorization.service';
import { ModerationCapabilitiesResponseDto } from '../dto/moderation-capabilities-response.dto';
import { ModerationService } from '../services/moderation.service';

@ApiTags('moderation') @ApiBearerAuth('firebase-auth') @UseGuards(FirebaseAuthGuard,ModerationRoleGuard) @RequireRoles(AuthorizationRole.MODERATOR,AuthorizationRole.ADMIN) @ApiForbiddenResponse({description:'Database-backed moderation role required'}) @Controller({path:'moderation',version:'1'})
export class ModerationController {
  constructor(private readonly service:ModerationService){}
  @Get('reports') @ApiOperation({summary:'List the moderation report queue'}) @ApiOkResponse({type:ModerationReportListResponseDto}) reports(@CurrentIdentity() i:AuthenticatedIdentity,@Query() q:ModerationReportQueryDto){return this.service.reports(i,q);}
  @Get('reports/:reportId') @ApiOkResponse({type:ModerationReportResponseDto}) report(@CurrentIdentity() i:AuthenticatedIdentity,@Param() p:ReportIdParamDto){return this.service.report(i,p.reportId);}
  @Post('reports/:reportId/claim') @ApiOkResponse({type:ModerationReportResponseDto}) claim(@CurrentIdentity() i:AuthenticatedIdentity,@Param() p:ReportIdParamDto){return this.service.claim(i,p.reportId);}
  @Post('reports/:reportId/release') @HttpCode(HttpStatus.NO_CONTENT) @ApiNoContentResponse() release(@CurrentIdentity() i:AuthenticatedIdentity,@Param() p:ReportIdParamDto){return this.service.release(i,p.reportId);}
  @Post('reports/:reportId/resolve') @ApiOkResponse({type:ModerationReportResponseDto}) resolve(@CurrentIdentity() i:AuthenticatedIdentity,@Param() p:ReportIdParamDto,@Body() d:ModerationNoteDto){return this.service.resolve(i,p.reportId,d);}
  @Post('reports/:reportId/reject') @ApiOkResponse({type:ModerationReportResponseDto}) reject(@CurrentIdentity() i:AuthenticatedIdentity,@Param() p:ReportIdParamDto,@Body() d:ModerationNoteDto){return this.service.reject(i,p.reportId,d);}
  @Post('posts/:postId/remove') @HttpCode(HttpStatus.NO_CONTENT) @ApiNoContentResponse() removePost(@CurrentIdentity() i:AuthenticatedIdentity,@Param() p:PostIdParamDto,@Body() d:ModerationActionDto){return this.service.removePost(i,p.postId,d);}
  @Post('posts/:postId/restore') @HttpCode(HttpStatus.NO_CONTENT) @ApiNoContentResponse() restorePost(@CurrentIdentity() i:AuthenticatedIdentity,@Param() p:PostIdParamDto,@Body() d:ModerationActionDto){return this.service.restorePost(i,p.postId,d);}
  @Post('comments/:commentId/remove') @HttpCode(HttpStatus.NO_CONTENT) @ApiNoContentResponse() removeComment(@CurrentIdentity() i:AuthenticatedIdentity,@Param('commentId') id:string,@Body() d:ModerationActionDto){return this.service.removeComment(i,id,d);}
  @Post('comments/:commentId/restore') @HttpCode(HttpStatus.NO_CONTENT) @ApiNoContentResponse() restoreComment(@CurrentIdentity() i:AuthenticatedIdentity,@Param('commentId') id:string,@Body() d:ModerationActionDto){return this.service.restoreComment(i,id,d);}
  @Post('users/:username/suspend') @HttpCode(HttpStatus.NO_CONTENT) @ApiNoContentResponse() suspendUser(@CurrentIdentity() i:AuthenticatedIdentity,@Param() p:UsernameParamDto,@Body() d:ModerationActionDto){return this.service.suspendUser(i,p.username,d);}
  @Post('users/:username/reactivate') @HttpCode(HttpStatus.NO_CONTENT) @ApiNoContentResponse() reactivateUser(@CurrentIdentity() i:AuthenticatedIdentity,@Param() p:UsernameParamDto,@Body() d:ModerationActionDto){return this.service.reactivateUser(i,p.username,d);}
  @Post('users/by-id/:userId/suspend') @HttpCode(HttpStatus.NO_CONTENT) @ApiOperation({summary:'Suspend an application user by stable ID'}) @ApiNoContentResponse() suspendUserById(@CurrentIdentity() i:AuthenticatedIdentity,@Param() p:UserIdParamDto,@Body() d:ModerationActionDto){return this.service.suspendUserById(i,p.userId,d);}
  @Post('users/by-id/:userId/reactivate') @HttpCode(HttpStatus.NO_CONTENT) @ApiOperation({summary:'Reactivate an application user by stable ID'}) @ApiNoContentResponse() reactivateUserById(@CurrentIdentity() i:AuthenticatedIdentity,@Param() p:UserIdParamDto,@Body() d:ModerationActionDto){return this.service.reactivateUserById(i,p.userId,d);}
}

@ApiTags('moderation') @ApiBearerAuth('firebase-auth') @UseGuards(FirebaseAuthGuard,ModerationRoleGuard) @RequireRoles(AuthorizationRole.ADMIN) @Controller({path:'moderation/audit-logs',version:'1'})
export class ModerationAuditController {constructor(private readonly service:ModerationService){} @Get() @ApiOperation({summary:'List append-only moderation audit records (ADMIN only)'}) @ApiOkResponse() list(@CurrentIdentity() i:AuthenticatedIdentity,@Query() q:AuditQueryDto){return this.service.audit(i,q);}}

@ApiTags('me') @ApiBearerAuth('firebase-auth') @UseGuards(FirebaseAuthGuard) @Controller({path:'me',version:'1'})
export class ModerationCapabilitiesController {
  constructor(private readonly authorization: ModerationAuthorizationService) {}
  @Get('moderation-capabilities')
  @ApiOperation({summary:'Get current user moderation capabilities',description:'Read-only UX discovery from database-backed roles; moderation endpoints enforce authorization independently.'})
  @ApiOkResponse({type:ModerationCapabilitiesResponseDto,description:'ACTIVE REGISTERED users without roles receive an empty role list and false capabilities.'})
  @ApiUnauthorizedResponse({description:'Firebase authentication failed'})
  @ApiForbiddenResponse({description:'Application account is inactive or registration is required'})
  capabilities(@CurrentIdentity() identity:AuthenticatedIdentity):Promise<ModerationCapabilitiesResponseDto>{return this.authorization.capabilities(identity);}
}
