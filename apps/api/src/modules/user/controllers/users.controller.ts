import { Body, Controller, Delete, Get, HttpCode, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiForbiddenResponse, ApiNoContentResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiParam, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { CurrentIdentity } from '../../auth/current-identity.decorator';
import { FirebaseAuthGuard } from '../../auth/firebase-auth.guard';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { FollowListQueryDto } from '../dto/follow-list-query.dto';
import { FollowListResponseDto } from '../dto/follow-list-response.dto';
import { PublicProfileResponseDto } from '../dto/public-profile-response.dto';
import { CreateUserReportDto } from '../dto/create-user-report.dto';
import { BlockService } from '../services/block.service';
import { FollowService } from '../services/follow.service';
import { ReportService } from '../services/report.service';

@ApiTags('users')
@ApiBearerAuth('firebase-auth')
@UseGuards(FirebaseAuthGuard)
@Controller({ path: 'users', version: '1' })
export class UsersController {
  constructor(
    private readonly follows: FollowService,
    private readonly blocks: BlockService,
    private readonly reports: ReportService,
  ) {}

  @Post(':username/block')
  @HttpCode(204)
  @ApiOperation({ summary: 'Block a registered user and remove mutual follows' })
  @ApiNoContentResponse({ description: 'The target is blocked' })
  @ApiBadRequestResponse({ description: 'Username is invalid or target is the requester' })
  @ApiUnauthorizedResponse({ description: 'Firebase authentication failed' })
  @ApiForbiddenResponse({ description: 'Account is inactive or registration is required' })
  @ApiNotFoundResponse({ description: 'Target public profile or application session was not found' })
  block(@CurrentIdentity() identity: AuthenticatedIdentity, @Param('username') username: string): Promise<void> {
    return this.blocks.block(identity, username);
  }

  @Delete(':username/block')
  @HttpCode(204)
  @ApiOperation({ summary: 'Unblock a registered user' })
  @ApiNoContentResponse({ description: 'The target is not blocked' })
  @ApiBadRequestResponse({ description: 'Username is invalid or target is the requester' })
  @ApiUnauthorizedResponse({ description: 'Firebase authentication failed' })
  @ApiForbiddenResponse({ description: 'Account is inactive or registration is required' })
  @ApiNotFoundResponse({ description: 'Target public profile or application session was not found' })
  unblock(@CurrentIdentity() identity: AuthenticatedIdentity, @Param('username') username: string): Promise<void> {
    return this.blocks.unblock(identity, username);
  }

  @Post(':username/report')
  @HttpCode(204)
  @ApiOperation({ summary: 'Report an active user profile' })
  @ApiNoContentResponse({ description: 'The report was submitted or already active' })
  @ApiBadRequestResponse({ description: 'Report input is invalid or target is the requester' })
  @ApiUnauthorizedResponse({ description: 'Firebase authentication failed' })
  @ApiForbiddenResponse({ description: 'Application account is not active' })
  @ApiNotFoundResponse({ description: 'Target public profile or application session was not found' })
  report(@CurrentIdentity() identity: AuthenticatedIdentity, @Param('username') username: string, @Body() input: CreateUserReportDto): Promise<void> {
    return this.reports.reportUser(identity, username, input);
  }

  @Get(':username')
  @ApiOperation({ summary: 'Get an active public user profile' })
  @ApiParam({ name: 'username', example: 'emre_35' })
  @ApiOkResponse({ type: PublicProfileResponseDto })
  @ApiBadRequestResponse({ description: 'Username is invalid' })
  @ApiUnauthorizedResponse({ description: 'Firebase authentication failed' })
  @ApiForbiddenResponse({ description: 'Application account is not active' })
  @ApiNotFoundResponse({ description: 'Public profile or application session was not found' })
  getProfile(@CurrentIdentity() identity: AuthenticatedIdentity, @Param('username') username: string): Promise<PublicProfileResponseDto> {
    return this.follows.getPublicProfile(identity, username);
  }

  @Post(':username/follow')
  @HttpCode(204)
  @ApiOperation({ summary: 'Follow a registered user' })
  @ApiNoContentResponse({ description: 'The target is followed or was already followed' })
  @ApiBadRequestResponse({ description: 'Username is invalid or target is the requester' })
  @ApiUnauthorizedResponse({ description: 'Firebase authentication failed' })
  @ApiForbiddenResponse({ description: 'Account is inactive or registration is required' })
  @ApiNotFoundResponse({ description: 'Target public profile or application session was not found' })
  follow(@CurrentIdentity() identity: AuthenticatedIdentity, @Param('username') username: string): Promise<void> {
    return this.follows.follow(identity, username);
  }

  @Delete(':username/follow')
  @HttpCode(204)
  @ApiOperation({ summary: 'Unfollow a registered user' })
  @ApiNoContentResponse({ description: 'The target is not followed' })
  @ApiBadRequestResponse({ description: 'Username is invalid or target is the requester' })
  @ApiUnauthorizedResponse({ description: 'Firebase authentication failed' })
  @ApiForbiddenResponse({ description: 'Account is inactive or registration is required' })
  @ApiNotFoundResponse({ description: 'Target public profile or application session was not found' })
  unfollow(@CurrentIdentity() identity: AuthenticatedIdentity, @Param('username') username: string): Promise<void> {
    return this.follows.unfollow(identity, username);
  }

  @Get(':username/followers')
  @ApiOperation({ summary: 'List followers newest first' })
  @ApiOkResponse({ type: FollowListResponseDto })
  @ApiBadRequestResponse({ description: 'Username, limit, or cursor is invalid' })
  @ApiUnauthorizedResponse({ description: 'Firebase authentication failed' })
  @ApiForbiddenResponse({ description: 'Application account is not active' })
  @ApiNotFoundResponse({ description: 'Public profile or application session was not found' })
  followers(@CurrentIdentity() identity: AuthenticatedIdentity, @Param('username') username: string, @Query() query: FollowListQueryDto): Promise<FollowListResponseDto> {
    return this.follows.listFollowers(identity, username, query);
  }

  @Get(':username/following')
  @ApiOperation({ summary: 'List followed users newest first' })
  @ApiOkResponse({ type: FollowListResponseDto })
  @ApiBadRequestResponse({ description: 'Username, limit, or cursor is invalid' })
  @ApiUnauthorizedResponse({ description: 'Firebase authentication failed' })
  @ApiForbiddenResponse({ description: 'Application account is not active' })
  @ApiNotFoundResponse({ description: 'Public profile or application session was not found' })
  following(@CurrentIdentity() identity: AuthenticatedIdentity, @Param('username') username: string, @Query() query: FollowListQueryDto): Promise<FollowListResponseDto> {
    return this.follows.listFollowing(identity, username, query);
  }
}
