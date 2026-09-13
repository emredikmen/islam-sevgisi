import { BadRequestException, ConflictException, ForbiddenException, GoneException, Inject, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PostStatus, UserType } from '@islam-sevgisi/shared';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { CreateUserReportDto } from '../../user/dto/create-user-report.dto';
import { BlockService } from '../../user/services/block.service';
import { ProfileService } from '../../user/services/profile.service';
import { ReportService } from '../../user/services/report.service';
import { UserService } from '../../user/services/user.service';
import { OBJECT_STORAGE, ObjectStoragePort } from '../../storage/object-storage.port';
import { CreatePostDto } from '../dto/create-post.dto';
import { Post } from '../entities/post.entity';
import { PostListQueryDto } from '../dto/post-list-query.dto';
import { PostListResponseDto, PostMediaResponseDto, PostResponseDto } from '../dto/post-response.dto';
import { MediaAttachmentError } from '../media-attachment.error';
import { PostCursor, PostMediaRow, PostRepository, PostRow } from '../repositories/post.repository';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Injectable()
export class PostService {
  constructor(
    private readonly posts: PostRepository,
    private readonly users: UserService,
    private readonly profiles: ProfileService,
    private readonly blocks: BlockService,
    private readonly reports: ReportService,
    private readonly config: ConfigService,
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStoragePort,
  ) {}

  async create(identity: AuthenticatedIdentity, input: CreatePostDto): Promise<PostResponseDto> {
    const user = await this.requireWriter(identity);
    if (!await this.profiles.findByUserId(user.id)) throw new ForbiddenException('Profile onboarding is required to create posts');
    const content = input.content?.trim() || null;
    const mediaUploadIds = input.mediaUploadIds ?? [];
    if (!content && mediaUploadIds.length === 0) throw new BadRequestException('Post content or media is required');
    if (mediaUploadIds.length > 0 && !this.config.get<boolean>('STORAGE_ENABLED')) throw new ServiceUnavailableException('Media storage is unavailable');
    let saved: Post;
    try {
      if (mediaUploadIds.length > 0) saved = await this.posts.createWithMedia(user.id, content, mediaUploadIds);
      else saved = await this.posts.save(this.posts.create({ authorUserId: user.id, content, status: PostStatus.ACTIVE, deletedAt: null }));
    } catch (error: unknown) { this.mapAttachmentError(error); }
    const row = await this.posts.findVisibleById(saved.id, user.id);
    if (!row) throw new NotFoundException('Post not found');
    return this.toResponse(row, true, await this.posts.findMediaByPostIds([row.id]));
  }

  async get(identity: AuthenticatedIdentity, postId: string): Promise<PostResponseDto> {
    const requester = await this.users.requireActiveByFirebaseUid(identity.firebaseUid);
    const row = await this.posts.findVisibleById(postId, requester.id);
    if (!row) throw new NotFoundException('Post not found');
    return this.toResponse(row, requester.userType === UserType.REGISTERED, await this.posts.findMediaByPostIds([row.id]));
  }

  async listUserPosts(identity: AuthenticatedIdentity, username: string, query: PostListQueryDto): Promise<PostListResponseDto> {
    const cursor = query.cursor ? this.decodeCursor(query.cursor) : undefined;
    const [requester, target] = await Promise.all([
      this.users.requireActiveByFirebaseUid(identity.firebaseUid),
      this.profiles.findActiveByUsername(username.trim().toLowerCase()),
    ]);
    if (!target) throw new NotFoundException('Public profile not found');
    await this.blocks.requireNoBlockBetween(requester.id, target.userId);
    const rows = await this.posts.findByAuthor(target.userId, requester.id, query.limit + 1, cursor);
    return this.toList(rows, query.limit, requester.userType === UserType.REGISTERED);
  }

  async delete(identity: AuthenticatedIdentity, postId: string): Promise<void> {
    const requester = await this.requireWriter(identity);
    const row = await this.posts.findReportableById(postId);
    if (!row) throw new NotFoundException('Post not found');
    if (row.authorUserId !== requester.id) throw new ForbiddenException('Only the author can delete this post');
    if (!await this.posts.softDelete(postId, requester.id)) throw new NotFoundException('Post not found');
  }

  like(identity: AuthenticatedIdentity, postId: string): Promise<void> { return this.addInteraction(identity, postId, 'like'); }
  bookmark(identity: AuthenticatedIdentity, postId: string): Promise<void> { return this.addInteraction(identity, postId, 'bookmark'); }
  unlike(identity: AuthenticatedIdentity, postId: string): Promise<void> { return this.removeInteraction(identity, postId, 'like'); }
  unbookmark(identity: AuthenticatedIdentity, postId: string): Promise<void> { return this.removeInteraction(identity, postId, 'bookmark'); }

  async listBookmarks(identity: AuthenticatedIdentity, query: PostListQueryDto): Promise<PostListResponseDto> {
    const requester = await this.requireWriter(identity);
    const cursor = query.cursor ? this.decodeCursor(query.cursor) : undefined;
    const rows = await this.posts.findBookmarks(requester.id, query.limit + 1, cursor);
    return this.toList(rows, query.limit, true, true);
  }

  async listFeed(identity: AuthenticatedIdentity, query: PostListQueryDto): Promise<PostListResponseDto> {
    const requester = await this.users.requireActiveByFirebaseUid(identity.firebaseUid);
    const cursor = query.cursor ? this.decodeCursor(query.cursor) : undefined;
    const includePersonalState = requester.userType === UserType.REGISTERED;
    const rows = includePersonalState
      ? await this.posts.findHomeFeed(requester.id, query.limit + 1, cursor)
      : await this.posts.findExplore(requester.id, false, query.limit + 1, cursor);
    return this.toList(rows, query.limit, includePersonalState);
  }

  async listExplore(identity: AuthenticatedIdentity, query: PostListQueryDto): Promise<PostListResponseDto> {
    const requester = await this.users.requireActiveByFirebaseUid(identity.firebaseUid);
    const cursor = query.cursor ? this.decodeCursor(query.cursor) : undefined;
    const includePersonalState = requester.userType === UserType.REGISTERED;
    const rows = await this.posts.findExplore(requester.id, includePersonalState, query.limit + 1, cursor);
    return this.toList(rows, query.limit, includePersonalState);
  }

  async report(identity: AuthenticatedIdentity, postId: string, input: CreateUserReportDto): Promise<void> {
    const row = await this.posts.findReportableById(postId);
    if (!row) throw new NotFoundException('Post not found');
    await this.reports.reportPost(identity, postId, row.authorUserId, input);
  }

  private async addInteraction(identity: AuthenticatedIdentity, postId: string, kind: 'like' | 'bookmark'): Promise<void> {
    const requester = await this.requireWriter(identity);
    const row = await this.posts.findVisibleById(postId, requester.id);
    if (!row || !await this.posts.addInteraction(kind, postId, requester.id, row.authorUserId)) throw new NotFoundException('Post not found');
  }

  private async removeInteraction(identity: AuthenticatedIdentity, postId: string, kind: 'like' | 'bookmark'): Promise<void> {
    const requester = await this.requireWriter(identity);
    if (!await this.posts.findVisibleById(postId, requester.id)) throw new NotFoundException('Post not found');
    await this.posts.deleteInteraction(kind, postId, requester.id);
  }

  private async requireWriter(identity: AuthenticatedIdentity) {
    const user = await this.users.requireActiveByFirebaseUid(identity.firebaseUid);
    if (user.userType !== UserType.REGISTERED) throw new ForbiddenException('Registration is required for this action');
    return user;
  }

  private toResponse(row: PostRow, includePersonalState: boolean, mediaRows: PostMediaRow[]): PostResponseDto {
    return { id: row.id, content: row.content, author: { username: row.username, displayName: row.displayName,
      avatarUrl: row.avatarUrl, accountType: row.accountType }, media: mediaRows.map((media) => this.toMediaResponse(media)), likeCount: Number(row.likeCount), commentCount: Number(row.commentCount ?? 0),
      isLiked: includePersonalState && Boolean(row.isLiked), isBookmarked: includePersonalState && Boolean(row.isBookmarked),
      createdAt: this.asDate(row.createdAt).toISOString() };
  }

  private async toList(rows: PostRow[], limit: number, includePersonalState: boolean, bookmarkCursor = false): Promise<PostListResponseDto> {
    const page = rows.slice(0, limit);
    const last = page[page.length - 1];
    const mediaRows = await this.posts.findMediaByPostIds(page.map((row) => row.id));
    const byPost = new Map<string, PostMediaRow[]>();
    for (const media of mediaRows) byPost.set(media.postId, [...(byPost.get(media.postId) ?? []), media]);
    return { items: page.map((row) => this.toResponse(row, includePersonalState, byPost.get(row.id) ?? [])), nextCursor: rows.length > limit && last
      ? this.encodeCursor(bookmarkCursor ? last.cursorCreatedAt : last.createdAt, bookmarkCursor ? last.cursorId : last.id) : null };
  }

  private toMediaResponse(media: PostMediaRow): PostMediaResponseDto {
    return { id: media.id, mediaType: media.mediaType, url: this.storage.getPublicUrl(media.storageKey), mimeType: media.mimeType,
      width: media.width, height: media.height, durationMs: media.durationMs, sortOrder: media.sortOrder };
  }

  private mapAttachmentError(error: unknown): never {
    if (!(error instanceof MediaAttachmentError)) throw error;
    if (error.failure === 'NOT_FOUND') throw new NotFoundException('Media upload not found');
    if (error.failure === 'EXPIRED') throw new GoneException('Media upload expired');
    if (error.failure === 'TOO_MANY_VIDEOS') throw new BadRequestException('A post can contain at most one video');
    throw new ConflictException('Media upload is not ready for attachment');
  }

  private encodeCursor(date: Date | undefined, id: string | undefined): string {
    if (!date || !id) throw new BadRequestException('Cursor state is invalid');
    return Buffer.from(JSON.stringify({ createdAt: this.asDate(date).toISOString(), id })).toString('base64url');
  }
  private decodeCursor(cursor: string): PostCursor {
    try {
      const value: unknown = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
      if (typeof value !== 'object' || value === null) throw new Error();
      const record = value as Record<string, unknown>;
      if (typeof record.createdAt !== 'string' || typeof record.id !== 'string' || !UUID_PATTERN.test(record.id)) throw new Error();
      const createdAt = new Date(record.createdAt);
      if (Number.isNaN(createdAt.getTime()) || createdAt.toISOString() !== record.createdAt) throw new Error();
      return { createdAt, id: record.id };
    } catch { throw new BadRequestException('Cursor is invalid'); }
  }
  private asDate(value: Date): Date { return value instanceof Date ? value : new Date(value); }
}
