/* eslint-disable @typescript-eslint/unbound-method */
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { AccountType, UserStatus, UserType } from '@islam-sevgisi/shared';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { Follow } from '../entities/follow.entity';
import { Profile } from '../entities/profile.entity';
import { User } from '../entities/user.entity';
import { FollowListRow, FollowRepository } from '../repositories/follow.repository';
import { ProfileRepository } from '../repositories/profile.repository';
import { UserService } from './user.service';
import { FollowService } from './follow.service';
import { BlockService } from './block.service';

const REQUESTER_ID = '11111111-1111-4111-8111-111111111111';
const TARGET_ID = '22222222-2222-4222-8222-222222222222';
const LISTED_ID = '33333333-3333-4333-8333-333333333333';
const FOLLOW_ID = '44444444-4444-4444-8444-444444444444';
const SECOND_FOLLOW_ID = '55555555-5555-4555-8555-555555555555';
const ROW_DATE = new Date('2026-08-23T10:00:00.000Z');

describe('FollowService', () => {
  const identity: AuthenticatedIdentity = { firebaseUid: 'firebase-uid', signInProvider: 'password', isAnonymous: false };
  let follows: jest.Mocked<FollowRepository>;
  let profiles: jest.Mocked<ProfileRepository>;
  let users: jest.Mocked<UserService>;
  let blocks: jest.Mocked<BlockService>;
  let service: FollowService;

  beforeEach(() => {
    follows = {
      findPair: jest.fn(), createIfNoBlock: jest.fn(), deletePair: jest.fn(), countFollowers: jest.fn(), countFollowing: jest.fn(),
      findFollowedUserIds: jest.fn(), findFollowers: jest.fn(), findFollowing: jest.fn(),
    } as unknown as jest.Mocked<FollowRepository>;
    profiles = { findActiveByUsername: jest.fn() } as unknown as jest.Mocked<ProfileRepository>;
    users = { requireActiveByFirebaseUid: jest.fn() } as unknown as jest.Mocked<UserService>;
    blocks = { requireNoBlockBetween: jest.fn() } as unknown as jest.Mocked<BlockService>;
    service = new FollowService(follows, profiles, users, blocks);
    users.requireActiveByFirebaseUid.mockResolvedValue(makeUser());
    profiles.findActiveByUsername.mockResolvedValue(makeProfile());
    follows.findPair.mockResolvedValue(null);
    follows.createIfNoBlock.mockResolvedValue(true);
    follows.countFollowers.mockResolvedValue(2);
    follows.countFollowing.mockResolvedValue(3);
    follows.findFollowedUserIds.mockResolvedValue(new Set());
    follows.findFollowers.mockResolvedValue([]);
    follows.findFollowing.mockResolvedValue([]);
  });

  it('returns only the public profile contract with counts and relation state', async () => {
    follows.findPair.mockResolvedValue(Object.assign(new Follow(), { id: 'relation' }));
    const result = await service.getPublicProfile(identity, 'TARGET_USER');
    expect(result).toEqual({ username: 'target_user', displayName: 'Target', bio: null, avatarUrl: null,
      coverUrl: null, accountType: AccountType.STANDARD, isPrivate: false, followerCount: 2,
      followingCount: 3, isSelf: false, isFollowing: true });
    expect(result).not.toHaveProperty('userId');
    expect(result).not.toHaveProperty('firebaseUid');
  });

  it('allows a GUEST to view a public profile and reports isFollowing=false', async () => {
    users.requireActiveByFirebaseUid.mockResolvedValue(makeUser({ userType: UserType.GUEST }));
    await expect(service.getPublicProfile(identity, 'target_user')).resolves.toEqual(expect.objectContaining({ isFollowing: false }));
    expect(follows.findPair).not.toHaveBeenCalled();
  });

  it('marks the requester own profile without looking up a follow relation', async () => {
    users.requireActiveByFirebaseUid.mockResolvedValue(makeUser({ id: TARGET_ID }));
    await expect(service.getPublicProfile(identity, 'target_user')).resolves.toEqual(expect.objectContaining({ isSelf: true, isFollowing: false }));
    expect(follows.findPair).not.toHaveBeenCalled();
  });

  it('returns 404 when the profile is missing or target is inactive', async () => {
    profiles.findActiveByUsername.mockResolvedValue(null);
    await expect(service.getPublicProfile(identity, 'missing_user')).rejects.toBeInstanceOf(NotFoundException);
  });

  it.each(['requester-blocks-target', 'target-blocks-requester'])('hides a %s public profile as 404', async () => {
    blocks.requireNoBlockBetween.mockRejectedValue(new NotFoundException('Public profile not found'));
    await expect(service.getPublicProfile(identity, 'target_user')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('propagates a missing application session when reading a profile', async () => {
    users.requireActiveByFirebaseUid.mockRejectedValue(new NotFoundException('Application user not found'));
    await expect(service.getPublicProfile(identity, 'target_user')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns zero counts without denormalized profile state', async () => {
    follows.countFollowers.mockResolvedValue(0);
    follows.countFollowing.mockResolvedValue(0);
    await expect(service.getPublicProfile(identity, 'target_user')).resolves.toEqual(
      expect.objectContaining({ followerCount: 0, followingCount: 0 }),
    );
  });

  it('returns 400 for an invalid username', async () => {
    await expect(service.getPublicProfile(identity, 'Bad-Name')).rejects.toBeInstanceOf(BadRequestException);
    expect(profiles.findActiveByUsername).not.toHaveBeenCalled();
  });

  it('creates a follow for an ACTIVE REGISTERED requester', async () => {
    await service.follow(identity, 'target_user');
    expect(follows.createIfNoBlock).toHaveBeenCalledWith(REQUESTER_ID, TARGET_ID);
  });

  it('allows direct follow of a private profile without creating a request workflow', async () => {
    profiles.findActiveByUsername.mockResolvedValue(makeProfile({ isPrivate: true }));
    await expect(service.follow(identity, 'target_user')).resolves.toBeUndefined();
    expect(follows.createIfNoBlock).toHaveBeenCalledTimes(1);
  });

  it('normalizes the target username before repository lookup', async () => {
    await service.follow(identity, 'TARGET_USER');
    expect(profiles.findActiveByUsername).toHaveBeenCalledWith('target_user');
  });

  it('rejects a GUEST follow as application authorization with 403', async () => {
    users.requireActiveByFirebaseUid.mockResolvedValue(makeUser({ userType: UserType.GUEST }));
    await expect(service.follow(identity, 'target_user')).rejects.toEqual(new ForbiddenException('Registration is required to follow users'));
    expect(follows.createIfNoBlock).not.toHaveBeenCalled();
  });

  it('preserves inactive requester authorization failures', async () => {
    users.requireActiveByFirebaseUid.mockRejectedValue(new ForbiddenException('Application account is not active'));
    await expect(service.follow(identity, 'target_user')).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('returns 404 when attempting to follow a legacy GUEST target profile', async () => {
    profiles.findActiveByUsername.mockResolvedValue(makeProfile({ user: makeUser({ id: TARGET_ID, userType: UserType.GUEST }) }));
    await expect(service.follow(identity, 'target_user')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects self-follow with 400', async () => {
    users.requireActiveByFirebaseUid.mockResolvedValue(makeUser({ id: TARGET_ID }));
    await expect(service.follow(identity, 'target_user')).rejects.toBeInstanceOf(BadRequestException);
    expect(follows.createIfNoBlock).not.toHaveBeenCalled();
  });

  it.each(['direct', 'reverse'])('rejects follow for a %s block relationship with 404', async () => {
    follows.createIfNoBlock.mockResolvedValue(false);
    await expect(service.follow(identity, 'target_user')).rejects.toBeInstanceOf(NotFoundException);
    expect(follows.createIfNoBlock).toHaveBeenCalled();
  });

  it('is idempotent when the follow already exists', async () => {
    await service.follow(identity, 'target_user');
    expect(follows.createIfNoBlock).toHaveBeenCalledTimes(1);
  });

  it('treats a concurrent pair unique collision as successful', async () => {
    follows.createIfNoBlock.mockResolvedValue(true);
    await expect(service.follow(identity, 'target_user')).resolves.toBeUndefined();
  });

  it('does not hide unrelated database failures', async () => {
    follows.createIfNoBlock.mockRejectedValue(new Error('database offline'));
    await expect(service.follow(identity, 'target_user')).rejects.toThrow('database offline');
  });

  it('deletes a follow pair and remains idempotent when no row exists', async () => {
    await expect(service.unfollow(identity, 'target_user')).resolves.toBeUndefined();
    expect(follows.deletePair).toHaveBeenCalledWith(REQUESTER_ID, TARGET_ID);
  });

  it('rejects GUEST unfollow with 403', async () => {
    users.requireActiveByFirebaseUid.mockResolvedValue(makeUser({ userType: UserType.GUEST }));
    await expect(service.unfollow(identity, 'target_user')).rejects.toBeInstanceOf(ForbiddenException);
    expect(follows.deletePair).not.toHaveBeenCalled();
  });

  it('rejects self-unfollow consistently with 400', async () => {
    users.requireActiveByFirebaseUid.mockResolvedValue(makeUser({ id: TARGET_ID }));
    await expect(service.unfollow(identity, 'target_user')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('lists followers with requester-specific isFollowing and no private fields', async () => {
    follows.findFollowers.mockResolvedValue([makeRow()]);
    follows.findFollowedUserIds.mockResolvedValue(new Set([LISTED_ID]));
    const result = await service.listFollowers(identity, 'target_user', { limit: 20 });
    expect(result).toEqual({ items: [{ username: 'listed_user', displayName: 'Listed', avatarUrl: null,
      accountType: AccountType.STANDARD, isFollowing: true }], nextCursor: null });
    expect(result.items[0]).not.toHaveProperty('userId');
  });

  it('allows a GUEST to list following and never reports follow relations', async () => {
    users.requireActiveByFirebaseUid.mockResolvedValue(makeUser({ userType: UserType.GUEST }));
    follows.findFollowing.mockResolvedValue([makeRow()]);
    const result = await service.listFollowing(identity, 'target_user', { limit: 20 });
    expect(result.items[0].isFollowing).toBe(false);
    expect(follows.findFollowedUserIds).not.toHaveBeenCalled();
  });

  it('returns an empty followers page without a cursor', async () => {
    await expect(service.listFollowers(identity, 'target_user', { limit: 20 })).resolves.toEqual({ items: [], nextCursor: null });
  });

  it('returns 404 when listing a profile that is unavailable', async () => {
    profiles.findActiveByUsername.mockResolvedValue(null);
    await expect(service.listFollowing(identity, 'missing_user', { limit: 20 })).rejects.toBeInstanceOf(NotFoundException);
  });

  it('hides a blocked target followers endpoint with 404', async () => {
    blocks.requireNoBlockBetween.mockRejectedValue(new NotFoundException('Public profile not found'));
    await expect(service.listFollowers(identity, 'target_user', { limit: 20 })).rejects.toBeInstanceOf(NotFoundException);
    expect(follows.findFollowers).not.toHaveBeenCalled();
  });

  it('hides a blocked target following endpoint with 404', async () => {
    blocks.requireNoBlockBetween.mockRejectedValue(new NotFoundException('Public profile not found'));
    await expect(service.listFollowing(identity, 'target_user', { limit: 20 })).rejects.toBeInstanceOf(NotFoundException);
    expect(follows.findFollowing).not.toHaveBeenCalled();
  });

  it('uses the following repository direction for a following list', async () => {
    await service.listFollowing(identity, 'target_user', { limit: 7 });
    expect(follows.findFollowing).toHaveBeenCalledWith(TARGET_ID, REQUESTER_ID, 8, undefined);
    expect(follows.findFollowers).not.toHaveBeenCalled();
  });

  it('requests one extra row and returns a stable next cursor', async () => {
    follows.findFollowers.mockResolvedValue([makeRow(), makeRow({ followId: SECOND_FOLLOW_ID })]);
    const firstPage = await service.listFollowers(identity, 'target_user', { limit: 1 });
    expect(follows.findFollowers).toHaveBeenCalledWith(TARGET_ID, REQUESTER_ID, 2, undefined);
    expect(firstPage.items).toHaveLength(1);
    expect(firstPage.nextCursor).not.toBeNull();
    await service.listFollowers(identity, 'target_user', { limit: 1, cursor: firstPage.nextCursor! });
    expect(follows.findFollowers).toHaveBeenLastCalledWith(TARGET_ID, REQUESTER_ID, 2, { createdAt: ROW_DATE, id: FOLLOW_ID });
  });

  it.each(['not-base64-json', Buffer.from('{}').toString('base64url'), Buffer.from(JSON.stringify({ createdAt: 'bad', id: FOLLOW_ID })).toString('base64url')])(
    'returns controlled 400 for invalid cursor %s', async (cursor) => {
      await expect(service.listFollowers(identity, 'target_user', { limit: 20, cursor })).rejects.toBeInstanceOf(BadRequestException);
      expect(follows.findFollowers).not.toHaveBeenCalled();
    },
  );
});

function makeUser(overrides: Partial<User> = {}): User {
  return Object.assign(new User(), { id: REQUESTER_ID, firebaseUid: 'firebase-uid', email: null,
    phoneNumber: null, userType: UserType.REGISTERED, status: UserStatus.ACTIVE, lastLoginAt: null,
    createdAt: new Date(), updatedAt: new Date(), deletedAt: null, ...overrides });
}

function makeProfile(overrides: Partial<Profile> = {}): Profile {
  const user = makeUser({ id: TARGET_ID });
  return Object.assign(new Profile(), { id: 'profile-id', userId: TARGET_ID, username: 'target_user',
    displayName: 'Target', bio: null, avatarUrl: null, coverUrl: null, accountType: AccountType.STANDARD,
    isPrivate: false, createdAt: new Date(), updatedAt: new Date(), user, ...overrides });
}

function makeRow(overrides: Partial<FollowListRow> = {}): FollowListRow {
  return { followId: FOLLOW_ID, createdAt: ROW_DATE, userId: LISTED_ID, username: 'listed_user',
    displayName: 'Listed', avatarUrl: null, accountType: AccountType.STANDARD, ...overrides };
}
