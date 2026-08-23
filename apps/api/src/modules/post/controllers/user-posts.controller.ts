import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { CurrentIdentity } from '../../auth/current-identity.decorator';
import { FirebaseAuthGuard } from '../../auth/firebase-auth.guard';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { PostListQueryDto } from '../dto/post-list-query.dto';
import { PostListResponseDto } from '../dto/post-response.dto';
import { PostService } from '../services/post.service';

@ApiTags('users') @ApiBearerAuth('firebase-auth') @UseGuards(FirebaseAuthGuard)
@ApiUnauthorizedResponse({ description: 'Firebase authentication failed' })
@Controller({ path: 'users', version: '1' })
export class UserPostsController {
  constructor(private readonly posts: PostService) {}
  @Get(':username/posts') @ApiOperation({ summary: 'List an active public profile posts' }) @ApiOkResponse({ type: PostListResponseDto })
  @ApiBadRequestResponse({ description: 'Pagination input is invalid' }) @ApiNotFoundResponse({ description: 'Profile was not found or is not visible' })
  list(@CurrentIdentity() identity: AuthenticatedIdentity, @Param('username') username: string, @Query() query: PostListQueryDto): Promise<PostListResponseDto> {
    return this.posts.listUserPosts(identity, username, query);
  }
}
