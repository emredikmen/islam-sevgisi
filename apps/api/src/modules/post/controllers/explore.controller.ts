import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiForbiddenResponse, ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { CurrentIdentity } from '../../auth/current-identity.decorator';
import { FirebaseAuthGuard } from '../../auth/firebase-auth.guard';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { PostListQueryDto } from '../dto/post-list-query.dto';
import { PostListResponseDto } from '../dto/post-response.dto';
import { PostService } from '../services/post.service';

@ApiTags('Explore')
@ApiBearerAuth('firebase-auth')
@UseGuards(FirebaseAuthGuard)
@ApiUnauthorizedResponse({ description: 'Firebase authentication failed' })
@ApiForbiddenResponse({ description: 'An active application account is required' })
@ApiBadRequestResponse({ description: 'Pagination input or cursor is invalid' })
@Controller({ path: 'explore', version: '1' })
export class ExploreController {
  constructor(private readonly posts: PostService) {}

  @Get('posts')
  @ApiOperation({ summary: 'List chronological public post discovery', description: 'Returns visible public posts independently of the requester follow graph.' })
  @ApiOkResponse({ type: PostListResponseDto })
  listPosts(@CurrentIdentity() identity: AuthenticatedIdentity, @Query() query: PostListQueryDto): Promise<PostListResponseDto> {
    return this.posts.listExplore(identity, query);
  }
}
