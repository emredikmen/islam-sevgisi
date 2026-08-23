import { Body, Controller, Delete, HttpCode, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiConflictResponse, ApiCreatedResponse, ApiForbiddenResponse, ApiGoneResponse, ApiNoContentResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiServiceUnavailableResponse, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { CurrentIdentity } from '../../auth/current-identity.decorator';
import { FirebaseAuthGuard } from '../../auth/firebase-auth.guard';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { CreateMediaUploadDto } from '../dto/create-media-upload.dto';
import { MediaUploadIntentResponseDto, MediaUploadStatusResponseDto } from '../dto/media-upload-response.dto';
import { MediaUploadService } from '../services/media-upload.service';

@ApiTags('Media uploads') @ApiBearerAuth('firebase-auth') @UseGuards(FirebaseAuthGuard)
@ApiUnauthorizedResponse({ description: 'Firebase authentication failed' })
@ApiForbiddenResponse({ description: 'Registration, active account, and profile onboarding are required' })
@ApiServiceUnavailableResponse({ description: 'Object storage is disabled or unavailable' })
@Controller({ path: 'media/uploads', version: '1' })
export class MediaUploadsController {
  constructor(private readonly uploads: MediaUploadService) {}

  @Post() @ApiOperation({ summary: 'Create a direct media upload intent', description: 'Returns a short-lived presigned PUT URL. Upload bytes go directly to S3-compatible storage.' })
  @ApiCreatedResponse({ type: MediaUploadIntentResponseDto }) @ApiBadRequestResponse({ description: 'Media metadata is invalid' })
  create(@CurrentIdentity() identity: AuthenticatedIdentity, @Body() input: CreateMediaUploadDto): Promise<MediaUploadIntentResponseDto> {
    return this.uploads.create(identity, input);
  }

  @Post(':uploadId/complete') @HttpCode(200) @ApiOperation({ summary: 'Verify and complete a direct media upload' })
  @ApiOkResponse({ type: MediaUploadStatusResponseDto }) @ApiBadRequestResponse({ description: 'Stored object metadata is invalid' })
  @ApiNotFoundResponse({ description: 'Owned upload was not found' }) @ApiConflictResponse({ description: 'Object is missing or upload state conflicts' })
  @ApiGoneResponse({ description: 'Upload session expired' })
  complete(@CurrentIdentity() identity: AuthenticatedIdentity, @Param('uploadId', new ParseUUIDPipe({ version: '4' })) uploadId: string): Promise<MediaUploadStatusResponseDto> {
    return this.uploads.complete(identity, uploadId);
  }

  @Delete(':uploadId') @HttpCode(204) @ApiOperation({ summary: 'Abort an unattached media upload' }) @ApiNoContentResponse()
  @ApiNotFoundResponse({ description: 'Owned upload was not found' }) @ApiConflictResponse({ description: 'Attached media cannot be aborted' })
  abort(@CurrentIdentity() identity: AuthenticatedIdentity, @Param('uploadId', new ParseUUIDPipe({ version: '4' })) uploadId: string): Promise<void> {
    return this.uploads.abort(identity, uploadId);
  }
}
