/* eslint-disable @typescript-eslint/unbound-method */
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { AccountType, PostStatus, ReportReason, UserStatus, UserType } from '@islam-sevgisi/shared';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { Profile } from '../../user/entities/profile.entity';
import { User } from '../../user/entities/user.entity';
import { BlockService } from '../../user/services/block.service';
import { ProfileService } from '../../user/services/profile.service';
import { ReportService } from '../../user/services/report.service';
import { UserService } from '../../user/services/user.service';
import { Post } from '../entities/post.entity';
import { PostRepository, PostRow } from '../repositories/post.repository';
import { PostService } from './post.service';
import { DeepPartial } from 'typeorm';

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
  let service: PostService;

  beforeEach(() => {
    posts = { create: jest.fn((input: DeepPartial<Post>): Post => Object.assign(new Post(), input)), save: jest.fn(), findVisibleById: jest.fn(),
      findReportableById: jest.fn(), findByAuthor: jest.fn(), findBookmarks: jest.fn(), addInteraction: jest.fn(),
      deleteInteraction: jest.fn(), softDelete: jest.fn() } as unknown as jest.Mocked<PostRepository>;
    users = { requireActiveByFirebaseUid: jest.fn() } as unknown as jest.Mocked<UserService>;
    profiles = { findByUserId: jest.fn(), findActiveByUsername: jest.fn() } as unknown as jest.Mocked<ProfileService>;
    blocks = { requireNoBlockBetween: jest.fn() } as unknown as jest.Mocked<BlockService>;
    reports = { reportPost: jest.fn() } as unknown as jest.Mocked<ReportService>;
    service = new PostService(posts, users, profiles, blocks, reports);
    users.requireActiveByFirebaseUid.mockResolvedValue(makeUser());
    profiles.findByUserId.mockResolvedValue(new Profile());
    profiles.findActiveByUsername.mockResolvedValue(Object.assign(new Profile(), { userId: AUTHOR_ID }));
    posts.save.mockResolvedValue(Object.assign(new Post(), { id: POST_ID }));
    posts.findVisibleById.mockResolvedValue(makeRow());
    posts.findReportableById.mockResolvedValue(makeRow());
    posts.findByAuthor.mockResolvedValue([]); posts.findBookmarks.mockResolvedValue([]);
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
