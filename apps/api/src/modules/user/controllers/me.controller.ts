import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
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

@ApiTags('me')
@ApiBearerAuth('firebase-auth')
@UseGuards(FirebaseAuthGuard)
@Controller({ path: 'me', version: '1' })
export class MeController {
  constructor(private readonly accounts: AccountService) {}

  @Get()
  @ApiOperation({ summary: 'Get the authenticated application user and profile' })
  @ApiOkResponse({ type: MeResponseDto })
  @ApiUnauthorizedResponse({ description: 'Firebase authentication failed' })
  @ApiForbiddenResponse({ description: 'Application account is not active' })
  @ApiNotFoundResponse({ description: 'Application session has not been created' })
  getMe(@CurrentIdentity() identity: AuthenticatedIdentity): Promise<MeResponseDto> {
    return this.accounts.getMe(identity);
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
