import { Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentIdentity } from '../../auth/current-identity.decorator';
import { FirebaseAuthGuard } from '../../auth/firebase-auth.guard';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { SessionResponseDto } from '../dto/session-response.dto';
import { AccountService } from '../services/account.service';

@ApiTags('auth')
@ApiBearerAuth('firebase-auth')
@UseGuards(FirebaseAuthGuard)
@Controller({ path: 'auth', version: '1' })
export class SessionController {
  constructor(private readonly accounts: AccountService) {}

  @Post('session')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Create or synchronize the application user session' })
  @ApiOkResponse({ type: SessionResponseDto })
  @ApiUnauthorizedResponse({ description: 'Firebase authentication failed' })
  @ApiForbiddenResponse({ description: 'Application account is not active' })
  syncSession(@CurrentIdentity() identity: AuthenticatedIdentity): Promise<SessionResponseDto> {
    return this.accounts.syncSession(identity);
  }
}
