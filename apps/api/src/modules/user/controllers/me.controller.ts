import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Patch, Query, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentIdentity } from '../../auth/current-identity.decorator';
import { FirebaseAuthGuard } from '../../auth/firebase-auth.guard';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { MeResponseDto } from '../dto/me-response.dto';
import { ProfileResponseDto } from '../dto/profile-response.dto';
import { UpdateProfileDto } from '../dto/update-profile.dto';
import { AccountService } from '../services/account.service';
import { BlockService } from '../services/block.service';
import { FollowListQueryDto } from '../dto/follow-list-query.dto';
import { BlockedUserListResponseDto } from '../dto/blocked-user-list-response.dto';
import { AccountDeletionService } from '../services/account-deletion.service';

@ApiTags('me')
@ApiBearerAuth('firebase-auth')
@UseGuards(FirebaseAuthGuard)
@Controller({ path: 'me', version: '1' })
export class MeController {
  constructor(private readonly accounts: AccountService, private readonly blocks: BlockService, private readonly deletion:AccountDeletionService) {}

  @Delete('account') @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({summary:'Permanently delete the authenticated account and owned application data'})
  deleteAccount(@CurrentIdentity() identity:AuthenticatedIdentity):Promise<void>{return this.deletion.deleteCurrent(identity);}

  @Get()
  @ApiOperation({ summary: 'Get the authenticated application user and profile' })
  @ApiOkResponse({ type: MeResponseDto })
  @ApiUnauthorizedResponse({ description: 'Firebase authentication failed' })
  @ApiForbiddenResponse({ description: 'Application account is not active' })
  @ApiNotFoundResponse({ description: 'Application session has not been created' })
  getMe(@CurrentIdentity() identity: AuthenticatedIdentity): Promise<MeResponseDto> {
    return this.accounts.getMe(identity);
  }

  @Get('blocked-users')
  @ApiOperation({ summary: 'List users blocked by the authenticated registered user' })
  @ApiOkResponse({ type: BlockedUserListResponseDto })
  @ApiBadRequestResponse({ description: 'Limit or cursor is invalid' })
  @ApiUnauthorizedResponse({ description: 'Firebase authentication failed' })
  @ApiForbiddenResponse({ description: 'Account is inactive or registration is required' })
  @ApiNotFoundResponse({ description: 'Application session has not been created' })
  blockedUsers(@CurrentIdentity() identity: AuthenticatedIdentity, @Query() query: FollowListQueryDto): Promise<BlockedUserListResponseDto> {
    return this.blocks.listBlockedUsers(identity, query);
  }

  @Patch('profile')
  @ApiOperation({ summary: 'Create or update the authenticated user profile' })
  @ApiOkResponse({ type: ProfileResponseDto })
  @ApiBadRequestResponse({ description: 'Profile input is invalid or username is reserved' })
  @ApiUnauthorizedResponse({ description: 'Firebase authentication failed' })
  @ApiForbiddenResponse({ description: 'Account is inactive or registration is required' })
  @ApiNotFoundResponse({ description: 'Application session has not been created' })
  @ApiConflictResponse({ description: 'Username is already in use' })
  upsertProfile(
    @CurrentIdentity() identity: AuthenticatedIdentity,
    @Body() input: UpdateProfileDto,
  ): Promise<ProfileResponseDto> {
    return this.accounts.upsertProfile(identity, input);
  }
}
