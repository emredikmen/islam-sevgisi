/* eslint-disable @typescript-eslint/unbound-method */
import { BadRequestException, ConflictException, ForbiddenException, GoneException, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { AccountType, PostMediaType, PostStatus, ReportReason, UserStatus, UserType } from '@islam-sevgisi/shared';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { Profile } from '../../user/entities/profile.entity';
import { User } from '../../user/entities/user.entity';
import { BlockService } from '../../user/services/block.service';
import { ProfileService } from '../../user/services/profile.service';
import { ReportService } from '../../user/services/report.service';
import { UserService } from '../../user/services/user.service';
import { Post } from '../entities/post.entity';
import { PostMediaRow, PostRepository, PostRow } from '../repositories/post.repository';
import { MediaAttachmentError } from '../media-attachment.error';
import { PostService } from './post.service';
import { DeepPartial } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { ObjectStoragePort } from '../../storage/object-storage.port';

const REQUESTER_ID = '11111111-1111-4111-8111-111111111111';
const AUTHOR_ID = '22222222-2222-4222-8222-222222222222';
const POST_ID = '33333333-3333-4333-8333-333333333333';
const CURSOR_ID = '44444444-4444-4444-8444-444444444444';
const CREATED_AT = new Date('2026-08-23T10:00:00.000Z');
const identity: AuthenticatedIdentity = { firebaseUid: 'uid', signInProvider: 'password', isAnonymous: false };

describe('PostService', () => {
  let posts: jest.Mocked<PostRepository>;
  let users: jest.Mocked<UserService>;
  let profiles: jest.Mocked<ProfileService>;
  let blocks: jest.Mocked<BlockService>;
  let reports: jest.Mocked<ReportService>;
  let config: jest.Mocked<ConfigService>;
  let storage: jest.Mocked<ObjectStoragePort>;
  let service: PostService;

  beforeEach(() => {
    posts = { create: jest.fn((input: DeepPartial<Post>): Post => Object.assign(new Post(), input)), save: jest.fn(), findVisibleById: jest.fn(),
      findReportableById: jest.fn(), findByAuthor: jest.fn(), findBookmarks: jest.fn(), findHomeFeed: jest.fn(), findExplore: jest.fn(),
      findMediaByPostIds: jest.fn(), createWithMedia: jest.fn(), addInteraction: jest.fn(),
      deleteInteraction: jest.fn(), softDelete: jest.fn() } as unknown as jest.Mocked<PostRepository>;
    users = { requireActiveByFirebaseUid: jest.fn() } as unknown as jest.Mocked<UserService>;
    profiles = { findByUserId: jest.fn(), findActiveByUsername: jest.fn() } as unknown as jest.Mocked<ProfileService>;
    blocks = { requireNoBlockBetween: jest.fn() } as unknown as jest.Mocked<BlockService>;
    reports = { reportPost: jest.fn() } as unknown as jest.Mocked<ReportService>;
    config = { get: jest.fn(() => true) } as unknown as jest.Mocked<ConfigService>;
    storage = { getPublicUrl: jest.fn((key: string) => `https://media.example/${key}`) } as unknown as jest.Mocked<ObjectStoragePort>;
    service = new PostService(posts, users, profiles, blocks, reports, config, storage);
    users.requireActiveByFirebaseUid.mockResolvedValue(makeUser());
    profiles.findByUserId.mockResolvedValue(new Profile());
    profiles.findActiveByUsername.mockResolvedValue(Object.assign(new Profile(), { userId: AUTHOR_ID }));
    posts.save.mockResolvedValue(Object.assign(new Post(), { id: POST_ID }));
    posts.createWithMedia.mockResolvedValue(Object.assign(new Post(), { id: POST_ID }));
    posts.findVisibleById.mockResolvedValue(makeRow());
    posts.findReportableById.mockResolvedValue(makeRow());
    posts.findByAuthor.mockResolvedValue([]); posts.findBookmarks.mockResolvedValue([]); posts.findHomeFeed.mockResolvedValue([]); posts.findExplore.mockResolvedValue([]); posts.findMediaByPostIds.mockResolvedValue([]);
    posts.addInteraction.mockResolvedValue(true); posts.softDelete.mockResolvedValue(true);
  });

  it('creates a post for ACTIVE REGISTERED plus profile', async () => {
    await expect(service.create(identity, { content: ' Selam ' })).resolves.toEqual(expect.objectContaining({ id: POST_ID }));
    expect(posts.create).toHaveBeenCalledWith(expect.objectContaining({ authorUserId: REQUESTER_ID, content: 'Selam', status: PostStatus.ACTIVE }));
  });
  it('rejects GUEST create with 403', async () => {
    users.requireActiveByFirebaseUid.mockResolvedValue(makeUser({ userType: UserType.GUEST }));
    await expect(service.create(identity, { content: 'text' })).rejects.toBeInstanceOf(ForbiddenException);
  });
  it('rejects REGISTERED without profile create with 403', async () => {
    profiles.findByUserId.mockResolvedValue(null);
    await expect(service.create(identity, { content: 'text' })).rejects.toBeInstanceOf(ForbiddenException);
  });
  it.each([UserStatus.SUSPENDED, UserStatus.DELETED])('preserves %s create 403', async (status) => {
    users.requireActiveByFirebaseUid.mockRejectedValue(new ForbiddenException(status));
    await expect(service.create(identity, { content: 'text' })).rejects.toBeInstanceOf(ForbiddenException);
  });
  it('trims content before persistence', async () => {
    await service.create(identity, { content: '\n düşünce \n' });
    expect(posts.create).toHaveBeenCalledWith(expect.objectContaining({ content: 'düşünce' }));
  });
  it('does not expose internal author fields in create response', async () => {
    const response = await service.create(identity, { content: 'text' });
    expect(response.author).toEqual({ username: 'author', displayName: 'Author', avatarUrl: null, accountType: AccountType.STANDARD });
    expect(response.author).not.toHaveProperty('userId'); expect(response.author).not.toHaveProperty('firebaseUid');
  });
  it('creates a media-only post atomically', async () => {
    await service.create(identity, { mediaUploadIds: [CURSOR_ID] });
    expect(posts.createWithMedia).toHaveBeenCalledWith(REQUESTER_ID, null, [CURSOR_ID]); expect(posts.save).not.toHaveBeenCalled();
  });
  it('creates text plus media with normalized content', async () => {
    await service.create(identity, { content: ' text ', mediaUploadIds: [CURSOR_ID] });
    expect(posts.createWithMedia).toHaveBeenCalledWith(REQUESTER_ID, 'text', [CURSOR_ID]);
  });
  it('rejects empty post input', async () => { await expect(service.create(identity, {})).rejects.toBeInstanceOf(BadRequestException); });
  it('keeps text-only post working while storage is disabled', async () => {
    config.get.mockReturnValue(false); await expect(service.create(identity, { content: 'text' })).resolves.toEqual(expect.objectContaining({ id: POST_ID }));
  });
  it('returns 503 for media attachment while storage is disabled', async () => {
    config.get.mockReturnValue(false); await expect(service.create(identity, { mediaUploadIds: [CURSOR_ID] })).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
  it.each([['NOT_FOUND', NotFoundException], ['NOT_READY', ConflictException], ['EXPIRED', GoneException], ['TOO_MANY_VIDEOS', BadRequestException]] as const)('maps attachment %s failure', async (failure, exception) => {
    posts.createWithMedia.mockRejectedValue(new MediaAttachmentError(failure));
    await expect(service.create(identity, { mediaUploadIds: [CURSOR_ID] })).rejects.toBeInstanceOf(exception);
  });
  it('returns public media without storage key or upload id', async () => {
    posts.findMediaByPostIds.mockResolvedValue([makeMediaRow()]);
    const result = await service.get(identity, POST_ID);
    expect(result.media[0]).toEqual(expect.objectContaining({ mediaType: PostMediaType.IMAGE, url: 'https://media.example/media/user/object', sortOrder: 0 }));
    expect(result.media[0]).not.toHaveProperty('storageKey'); expect(result.media[0]).not.toHaveProperty('uploadId');
  });
  it.each(['listUserPosts', 'listFeed', 'listExplore', 'listBookmarks'] as const)('%s loads media once for the page', async (method) => {
    posts.findByAuthor.mockResolvedValue([makeRow()]); posts.findHomeFeed.mockResolvedValue([makeRow()]); posts.findExplore.mockResolvedValue([makeRow()]); posts.findBookmarks.mockResolvedValue([makeRow()]);
    if (method === 'listUserPosts') await service.listUserPosts(identity, 'author', { limit: 20 });
    else await service[method](identity, { limit: 20 });
    expect(posts.findMediaByPostIds).toHaveBeenCalledTimes(1); expect(posts.findMediaByPostIds).toHaveBeenCalledWith([POST_ID]);
  });

  it.each([UserType.GUEST, UserType.REGISTERED])('allows %s post detail', async (userType) => {
    users.requireActiveByFirebaseUid.mockResolvedValue(makeUser({ userType }));
    await expect(service.get(identity, POST_ID)).resolves.toEqual(expect.objectContaining({ id: POST_ID, likeCount: 4 }));
  });
  it.each(['deleted', 'removed', 'inactive-author', 'blocked', 'reverse-blocked'])('returns 404 for %s post detail', async () => {
    posts.findVisibleById.mockResolvedValue(undefined);
    await expect(service.get(identity, POST_ID)).rejects.toBeInstanceOf(NotFoundException);
  });
  it('forces guest personal state false while preserving like count', async () => {
    users.requireActiveByFirebaseUid.mockResolvedValue(makeUser({ userType: UserType.GUEST }));
    const result = await service.get(identity, POST_ID);
    expect(result).toEqual(expect.objectContaining({ likeCount: 4, isLiked: false, isBookmarked: false }));
  });
  it('returns registered requester interaction state', async () => {
    const result = await service.get(identity, POST_ID);
    expect(result).toEqual(expect.objectContaining({ isLiked: true, isBookmarked: true }));
  });

  it('soft-deletes own post', async () => { posts.findReportableById.mockResolvedValue(makeRow({ authorUserId: REQUESTER_ID })); await service.delete(identity, POST_ID); expect(posts.softDelete).toHaveBeenCalledWith(POST_ID, REQUESTER_ID); });
  it('rejects deleting another author post', async () => { await expect(service.delete(identity, POST_ID)).rejects.toBeInstanceOf(ForbiddenException); });
  it('returns 404 deleting missing post', async () => { posts.findReportableById.mockResolvedValue(undefined); await expect(service.delete(identity, POST_ID)).rejects.toBeInstanceOf(NotFoundException); });
  it('returns 404 when concurrent delete wins', async () => {
    posts.findReportableById.mockResolvedValue(makeRow({ authorUserId: REQUESTER_ID })); posts.softDelete.mockResolvedValue(false);
    await expect(service.delete(identity, POST_ID)).rejects.toBeInstanceOf(NotFoundException);
  });
  it('deletes an owned active post successfully', async () => {
    posts.findReportableById.mockResolvedValue(makeRow({ authorUserId: REQUESTER_ID })); await expect(service.delete(identity, POST_ID)).resolves.toBeUndefined();
  });

  it('lists public user posts with one repository query', async () => {
    posts.findByAuthor.mockResolvedValue([makeRow()]);
    const result = await service.listUserPosts(identity, 'AUTHOR', { limit: 20 });
    expect(result.items).toHaveLength(1); expect(posts.findByAuthor).toHaveBeenCalledTimes(1);
  });
  it('returns empty list when author has no ACTIVE posts', async () => { await expect(service.listUserPosts(identity, 'author', { limit: 20 })).resolves.toEqual({ items: [], nextCursor: null }); });
  it('requires visible target before user post list', async () => { profiles.findActiveByUsername.mockResolvedValue(null); await expect(service.listUserPosts(identity, 'missing', { limit: 20 })).rejects.toBeInstanceOf(NotFoundException); });
  it.each(['direct', 'reverse'])('returns 404 for %s blocked user post list', async () => {
    blocks.requireNoBlockBetween.mockRejectedValue(new NotFoundException()); await expect(service.listUserPosts(identity, 'author', { limit: 20 })).rejects.toBeInstanceOf(NotFoundException);
  });
  it('uses limit plus one and emits deterministic cursor', async () => {
    posts.findByAuthor.mockResolvedValue([makeRow(), makeRow({ id: CURSOR_ID })]);
    const result = await service.listUserPosts(identity, 'author', { limit: 1 });
    expect(posts.findByAuthor).toHaveBeenCalledWith(AUTHOR_ID, REQUESTER_ID, 2, undefined); expect(result.nextCursor).not.toBeNull();
  });
  it.each(['bad', Buffer.from('{}').toString('base64url')])('rejects invalid cursor %s', async (cursor) => {
    await expect(service.listUserPosts(identity, 'author', { limit: 20, cursor })).rejects.toBeInstanceOf(BadRequestException);
  });

  it.each(['like', 'bookmark'] as const)('allows registered %s', async (kind) => {
    await service[kind](identity, POST_ID); expect(posts.addInteraction).toHaveBeenCalledWith(kind, POST_ID, REQUESTER_ID, AUTHOR_ID);
  });
  it.each(['like', 'bookmark'] as const)('rejects guest %s with 403', async (kind) => {
    users.requireActiveByFirebaseUid.mockResolvedValue(makeUser({ userType: UserType.GUEST })); await expect(service[kind](identity, POST_ID)).rejects.toBeInstanceOf(ForbiddenException);
  });
  it.each(['like', 'bookmark'] as const)('returns 404 for blocked/deleted %s target', async (kind) => {
    posts.findVisibleById.mockResolvedValue(undefined); await expect(service[kind](identity, POST_ID)).rejects.toBeInstanceOf(NotFoundException);
  });
  it.each(['like', 'bookmark'] as const)('returns 404 when concurrent visibility changes during %s', async (kind) => {
    posts.addInteraction.mockResolvedValue(false); await expect(service[kind](identity, POST_ID)).rejects.toBeInstanceOf(NotFoundException);
  });
  it.each(['like', 'bookmark'] as const)('duplicate %s remains idempotent', async (kind) => { await service[kind](identity, POST_ID); await service[kind](identity, POST_ID); expect(posts.addInteraction).toHaveBeenCalledTimes(2); });
  it.each([['unlike', 'like'], ['unbookmark', 'bookmark']] as const)('%s deletes existing or missing relation idempotently', async (method, kind) => {
    await service[method](identity, POST_ID); expect(posts.deleteInteraction).toHaveBeenCalledWith(kind, POST_ID, REQUESTER_ID);
  });
  it.each(['unlike', 'unbookmark'] as const)('rejects guest %s with 403', async (method) => {
    users.requireActiveByFirebaseUid.mockResolvedValue(makeUser({ userType: UserType.GUEST })); await expect(service[method](identity, POST_ID)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('lists bookmarks with bookmark ordering cursor fields', async () => {
    posts.findBookmarks.mockResolvedValue([makeRow({ cursorCreatedAt: CREATED_AT, cursorId: CURSOR_ID }), makeRow()]);
    const result = await service.listBookmarks(identity, { limit: 1 }); expect(posts.findBookmarks).toHaveBeenCalledWith(REQUESTER_ID, 2, undefined); expect(result.nextCursor).not.toBeNull();
  });
  it('rejects guest bookmark list with 403', async () => { users.requireActiveByFirebaseUid.mockResolvedValue(makeUser({ userType: UserType.GUEST })); await expect(service.listBookmarks(identity, { limit: 20 })).rejects.toBeInstanceOf(ForbiddenException); });
  it.each(['deleted-post', 'inactive-author', 'blocked-author'])('relies on SQL-filtered bookmark list for %s', async () => {
    posts.findBookmarks.mockResolvedValue([]); await expect(service.listBookmarks(identity, { limit: 20 })).resolves.toEqual({ items: [], nextCursor: null }); expect(posts.findBookmarks).toHaveBeenCalledTimes(1);
  });
  it('bookmark list exposes only requester personal state', async () => { posts.findBookmarks.mockResolvedValue([makeRow()]); const result = await service.listBookmarks(identity, { limit: 20 }); expect(result.items[0]).not.toHaveProperty('bookmarkUserId'); });

  describe('chronological feeds', () => {
    it('uses the registered home query with requester state and limit plus one', async () => {
      posts.findHomeFeed.mockResolvedValue([makeRow()]);
      const result = await service.listFeed(identity, { limit: 20 });
      expect(posts.findHomeFeed).toHaveBeenCalledWith(REQUESTER_ID, 21, undefined);
      expect(posts.findExplore).not.toHaveBeenCalled();
      expect(result.items[0]).toEqual(expect.objectContaining({ likeCount: 4, isLiked: true, isBookmarked: true }));
    });

    it('does not fall back to explore for an empty registered feed', async () => {
      await expect(service.listFeed(identity, { limit: 20 })).resolves.toEqual({ items: [], nextCursor: null });
      expect(posts.findExplore).not.toHaveBeenCalled();
    });

    it('uses chronological discovery for guest feed and forces private state false', async () => {
      users.requireActiveByFirebaseUid.mockResolvedValue(makeUser({ userType: UserType.GUEST }));
      posts.findExplore.mockResolvedValue([makeRow()]);
      const result = await service.listFeed(identity, { limit: 20 });
      expect(posts.findExplore).toHaveBeenCalledWith(REQUESTER_ID, false, 21, undefined);
      expect(result.items[0]).toEqual(expect.objectContaining({ likeCount: 4, isLiked: false, isBookmarked: false }));
    });

    it.each([UserType.GUEST, UserType.REGISTERED])('allows ACTIVE %s explore', async (userType) => {
      users.requireActiveByFirebaseUid.mockResolvedValue(makeUser({ userType }));
      posts.findExplore.mockResolvedValue([makeRow()]);
      await expect(service.listExplore(identity, { limit: 20 })).resolves.toEqual(expect.objectContaining({ items: [expect.objectContaining({ id: POST_ID })] }));
      expect(posts.findExplore).toHaveBeenCalledWith(REQUESTER_ID, userType === UserType.REGISTERED, 21, undefined);
    });

    it('preserves registered interaction state in explore', async () => {
      posts.findExplore.mockResolvedValue([makeRow()]);
      const result = await service.listExplore(identity, { limit: 20 });
      expect(result.items[0]).toEqual(expect.objectContaining({ isLiked: true, isBookmarked: true }));
    });

    it('forces guest interaction state false in explore', async () => {
      users.requireActiveByFirebaseUid.mockResolvedValue(makeUser({ userType: UserType.GUEST }));
      posts.findExplore.mockResolvedValue([makeRow()]);
      const result = await service.listExplore(identity, { limit: 20 });
      expect(result.items[0]).toEqual(expect.objectContaining({ isLiked: false, isBookmarked: false }));
    });

    it.each(['feed', 'explore'] as const)('%s emits a next cursor from the last returned createdAt and id', async (kind) => {
      const rows = [makeRow(), makeRow({ id: CURSOR_ID })];
      if (kind === 'feed') posts.findHomeFeed.mockResolvedValue(rows); else posts.findExplore.mockResolvedValue(rows);
      const result = kind === 'feed' ? await service.listFeed(identity, { limit: 1 }) : await service.listExplore(identity, { limit: 1 });
      expect(result.items).toHaveLength(1); expect(result.nextCursor).not.toBeNull();
    });

    it.each(['feed', 'explore'] as const)('%s cursor continues with decoded deterministic key', async (kind) => {
      const cursor = Buffer.from(JSON.stringify({ createdAt: CREATED_AT.toISOString(), id: CURSOR_ID })).toString('base64url');
      if (kind === 'feed') await service.listFeed(identity, { limit: 1, cursor }); else await service.listExplore(identity, { limit: 1, cursor });
      const expected = { createdAt: CREATED_AT, id: CURSOR_ID };
      if (kind === 'feed') expect(posts.findHomeFeed).toHaveBeenCalledWith(REQUESTER_ID, 2, expected);
      else expect(posts.findExplore).toHaveBeenCalledWith(REQUESTER_ID, true, 2, expected);
    });

    it.each(['feed', 'explore'] as const)('%s rejects an invalid cursor before querying posts', async (kind) => {
      const action = kind === 'feed' ? service.listFeed(identity, { limit: 20, cursor: 'invalid' }) : service.listExplore(identity, { limit: 20, cursor: 'invalid' });
      await expect(action).rejects.toBeInstanceOf(BadRequestException);
      expect(posts.findHomeFeed).not.toHaveBeenCalled(); expect(posts.findExplore).not.toHaveBeenCalled();
    });

    it.each([UserStatus.SUSPENDED, UserStatus.DELETED])('rejects %s requester for feed and explore', async (status) => {
      users.requireActiveByFirebaseUid.mockRejectedValue(new ForbiddenException(status));
      await expect(service.listFeed(identity, { limit: 20 })).rejects.toBeInstanceOf(ForbiddenException);
      await expect(service.listExplore(identity, { limit: 20 })).rejects.toBeInstanceOf(ForbiddenException);
    });

    it.each(['firebaseUid', 'authorUserId', 'email', 'deletedAt', 'status'])('does not expose internal %s', async (field) => {
      posts.findHomeFeed.mockResolvedValue([makeRow()]);
      const result = await service.listFeed(identity, { limit: 20 });
      expect(result.items[0]).not.toHaveProperty(field); expect(result.items[0]?.author).not.toHaveProperty(field);
    });
  });

  it.each([UserType.GUEST, UserType.REGISTERED])('allows ACTIVE %s post report', async (userType) => {
    users.requireActiveByFirebaseUid.mockResolvedValue(makeUser({ userType })); await service.report(identity, POST_ID, { reason: ReportReason.SPAM }); expect(reports.reportPost).toHaveBeenCalledWith(identity, POST_ID, AUTHOR_ID, { reason: ReportReason.SPAM });
  });
  it.each(['missing', 'deleted'])('returns 404 reporting %s post', async () => { posts.findReportableById.mockResolvedValue(undefined); await expect(service.report(identity, POST_ID, { reason: ReportReason.SPAM })).rejects.toBeInstanceOf(NotFoundException); });
  it('propagates self-report 400', async () => { reports.reportPost.mockRejectedValue(new BadRequestException()); await expect(service.report(identity, POST_ID, { reason: ReportReason.SPAM })).rejects.toBeInstanceOf(BadRequestException); });
  it('does not apply block visibility to report target resolution', async () => { await service.report(identity, POST_ID, { reason: ReportReason.HATE }); expect(blocks.requireNoBlockBetween).not.toHaveBeenCalled(); });
  it('returns no moderation or internal report response', async () => { await expect(service.report(identity, POST_ID, { reason: ReportReason.OTHER })).resolves.toBeUndefined(); });
});

function makeUser(overrides: Partial<User> = {}): User {
  return Object.assign(new User(), { id: REQUESTER_ID, firebaseUid: 'uid', userType: UserType.REGISTERED, status: UserStatus.ACTIVE, deletedAt: null, ...overrides });
}
function makeRow(overrides: Partial<PostRow> = {}): PostRow {
  return { id: POST_ID, authorUserId: AUTHOR_ID, content: 'content', createdAt: CREATED_AT, username: 'author', displayName: 'Author',
    avatarUrl: null, accountType: AccountType.STANDARD, likeCount: '4', isLiked: true, isBookmarked: true, ...overrides };
}
function makeMediaRow(overrides: Partial<PostMediaRow> = {}): PostMediaRow {
  return { id: CURSOR_ID, postId: POST_ID, mediaType: PostMediaType.IMAGE, storageKey: 'media/user/object', mimeType: 'image/jpeg',
    width: null, height: null, durationMs: null, sortOrder: 0, ...overrides };
}
