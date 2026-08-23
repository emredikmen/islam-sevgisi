import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiForbiddenResponse, ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { CurrentIdentity } from '../../auth/current-identity.decorator';
import { FirebaseAuthGuard } from '../../auth/firebase-auth.guard';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { PostListQueryDto } from '../dto/post-list-query.dto';
import { PostListResponseDto } from '../dto/post-response.dto';
import { PostService } from '../services/post.service';

@ApiTags('Feed')
@ApiBearerAuth('firebase-auth')
@UseGuards(FirebaseAuthGuard)
@ApiUnauthorizedResponse({ description: 'Firebase authentication failed' })
@ApiForbiddenResponse({ description: 'An active application account is required' })
@ApiBadRequestResponse({ description: 'Pagination input or cursor is invalid' })
@Controller({ path: 'feed', version: '1' })
export class FeedController {
  constructor(private readonly posts: PostService) {}

  @Get()
  @ApiOperation({ summary: 'List the chronological home feed', description: 'Registered users see their own and followed users posts. Guests receive chronological public discovery.' })
  @ApiOkResponse({ type: PostListResponseDto })
  list(@CurrentIdentity() identity: AuthenticatedIdentity, @Query() query: PostListQueryDto): Promise<PostListResponseDto> {
    return this.posts.listFeed(identity, query);
  }
}
