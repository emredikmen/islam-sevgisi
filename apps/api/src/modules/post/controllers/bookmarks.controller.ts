import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiForbiddenResponse, ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { CurrentIdentity } from '../../auth/current-identity.decorator';
import { FirebaseAuthGuard } from '../../auth/firebase-auth.guard';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { PostListQueryDto } from '../dto/post-list-query.dto';
import { PostListResponseDto } from '../dto/post-response.dto';
import { PostService } from '../services/post.service';

@ApiTags('me') @ApiBearerAuth('firebase-auth') @UseGuards(FirebaseAuthGuard)
@ApiUnauthorizedResponse({ description: 'Firebase authentication failed' })
@ApiBadRequestResponse({ description: 'Pagination input is invalid' })
@Controller({ path: 'me', version: '1' })
export class BookmarksController {
  constructor(private readonly posts: PostService) {}
  @Get('bookmarks') @ApiOperation({ summary: 'List the registered requester bookmarks' }) @ApiOkResponse({ type: PostListResponseDto })
  @ApiForbiddenResponse({ description: 'Registration and an active account are required' })
  list(@CurrentIdentity() identity: AuthenticatedIdentity, @Query() query: PostListQueryDto): Promise<PostListResponseDto> {
    return this.posts.listBookmarks(identity, query);
  }
}
