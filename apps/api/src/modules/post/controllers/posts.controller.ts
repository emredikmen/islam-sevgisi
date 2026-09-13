import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post as HttpPost, Query, UseGuards } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiCreatedResponse, ApiForbiddenResponse, ApiNoContentResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { CurrentIdentity } from '../../auth/current-identity.decorator';
import { FirebaseAuthGuard } from '../../auth/firebase-auth.guard';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { CreateUserReportDto } from '../../user/dto/create-user-report.dto';
import { CreatePostDto } from '../dto/create-post.dto';
import { CommentListQueryDto, CommentListResponseDto, CommentResponseDto, CreateCommentDto } from '../dto/comment.dto';
import { PostResponseDto } from '../dto/post-response.dto';
import { PostService } from '../services/post.service';
import { CommentService } from '../services/comment.service';

@ApiTags('posts') @ApiBearerAuth('firebase-auth') @UseGuards(FirebaseAuthGuard)
@ApiUnauthorizedResponse({ description: 'Firebase authentication failed' })
@ApiBadRequestResponse({ description: 'Request input or post id is invalid' })
@ApiForbiddenResponse({ description: 'Application authorization failed' })
@ApiNotFoundResponse({ description: 'Post was not found or is not visible' })
@Controller({ path: 'posts', version: '1' })
export class PostsController {
  constructor(private readonly posts: PostService,private readonly comments:CommentService) {}
  @HttpPost(':postId/comments') @ApiCreatedResponse({type:CommentResponseDto})
  createComment(@CurrentIdentity() identity:AuthenticatedIdentity,@Param('postId',new ParseUUIDPipe({version:'4'})) postId:string,@Body() input:CreateCommentDto){return this.comments.create(identity,postId,input);}
  @Get(':postId/comments') @ApiOkResponse({type:CommentListResponseDto})
  listComments(@CurrentIdentity() identity:AuthenticatedIdentity,@Param('postId',new ParseUUIDPipe({version:'4'})) postId:string,@Query() query:CommentListQueryDto){return this.comments.list(identity,postId,query);}
  @HttpPost() @ApiOperation({ summary: 'Create a text and/or media post' }) @ApiCreatedResponse({ type: PostResponseDto })
  @ApiBadRequestResponse({ description: 'Post content or media upload ids are invalid' }) @ApiForbiddenResponse({ description: 'Registration, active account, and profile onboarding are required' })
  @ApiUnauthorizedResponse({ description: 'Firebase authentication failed' })
  create(@CurrentIdentity() identity: AuthenticatedIdentity, @Body() input: CreatePostDto): Promise<PostResponseDto> { return this.posts.create(identity, input); }

  @Get(':postId') @ApiOperation({ summary: 'Get a visible active post' }) @ApiOkResponse({ type: PostResponseDto })
  @ApiBadRequestResponse({ description: 'Post id is invalid' }) @ApiNotFoundResponse({ description: 'Post was not found or is not visible' })
  get(@CurrentIdentity() identity: AuthenticatedIdentity, @Param('postId', new ParseUUIDPipe({ version: '4' })) postId: string): Promise<PostResponseDto> { return this.posts.get(identity, postId); }

  @Delete(':postId') @HttpCode(204) @ApiOperation({ summary: 'Soft-delete an authored post' }) @ApiNoContentResponse()
  @ApiForbiddenResponse({ description: 'Registration is required or requester is not the author' }) @ApiNotFoundResponse({ description: 'Active post was not found' })
  delete(@CurrentIdentity() identity: AuthenticatedIdentity, @Param('postId', new ParseUUIDPipe({ version: '4' })) postId: string): Promise<void> { return this.posts.delete(identity, postId); }

  @HttpPost(':postId/like') @HttpCode(204) @ApiOperation({ summary: 'Like a visible post' }) @ApiNoContentResponse()
  like(@CurrentIdentity() identity: AuthenticatedIdentity, @Param('postId', new ParseUUIDPipe({ version: '4' })) postId: string): Promise<void> { return this.posts.like(identity, postId); }
  @Delete(':postId/like') @HttpCode(204) @ApiOperation({ summary: 'Unlike a visible post' }) @ApiNoContentResponse()
  unlike(@CurrentIdentity() identity: AuthenticatedIdentity, @Param('postId', new ParseUUIDPipe({ version: '4' })) postId: string): Promise<void> { return this.posts.unlike(identity, postId); }
  @HttpPost(':postId/bookmark') @HttpCode(204) @ApiOperation({ summary: 'Bookmark a visible post' }) @ApiNoContentResponse()
  bookmark(@CurrentIdentity() identity: AuthenticatedIdentity, @Param('postId', new ParseUUIDPipe({ version: '4' })) postId: string): Promise<void> { return this.posts.bookmark(identity, postId); }
  @Delete(':postId/bookmark') @HttpCode(204) @ApiOperation({ summary: 'Remove a post bookmark' }) @ApiNoContentResponse()
  unbookmark(@CurrentIdentity() identity: AuthenticatedIdentity, @Param('postId', new ParseUUIDPipe({ version: '4' })) postId: string): Promise<void> { return this.posts.unbookmark(identity, postId); }

  @HttpPost(':postId/report') @HttpCode(204) @ApiOperation({ summary: 'Report an active post' }) @ApiNoContentResponse()
  @ApiBadRequestResponse({ description: 'Report input is invalid or requester authored the post' }) @ApiNotFoundResponse({ description: 'Active post was not found' })
  report(@CurrentIdentity() identity: AuthenticatedIdentity, @Param('postId', new ParseUUIDPipe({ version: '4' })) postId: string, @Body() input: CreateUserReportDto): Promise<void> { return this.posts.report(identity, postId, input); }
}
