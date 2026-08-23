import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { UserType } from '@islam-sevgisi/shared';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { FollowListQueryDto } from '../dto/follow-list-query.dto';
import { FollowListResponseDto } from '../dto/follow-list-response.dto';
import { PublicProfileResponseDto } from '../dto/public-profile-response.dto';
import { Profile } from '../entities/profile.entity';
import { User } from '../entities/user.entity';
import { FollowCursorBoundary, FollowListRow, FollowRepository } from '../repositories/follow.repository';
import { ProfileRepository } from '../repositories/profile.repository';
import { UserService } from './user.service';
import { BlockService } from './block.service';

const USERNAME_PATTERN = /^[a-z0-9_]{3,30}$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Injectable()
export class FollowService {
  constructor(
    private readonly follows: FollowRepository,
    private readonly profiles: ProfileRepository,
    private readonly users: UserService,
    private readonly blocks: BlockService,
  ) {}

  async getPublicProfile(identity: AuthenticatedIdentity, username: string): Promise<PublicProfileResponseDto> {
    const [requester, target] = await Promise.all([
      this.users.requireActiveByFirebaseUid(identity.firebaseUid),
      this.requirePublicProfile(username),
    ]);
    const [, followerCount, followingCount, relation] = await Promise.all([
      this.blocks.requireNoBlockBetween(requester.id, target.userId),
      this.follows.countFollowers(target.userId),
      this.follows.countFollowing(target.userId),
      requester.userType === UserType.REGISTERED && requester.id !== target.userId
        ? this.follows.findPair(requester.id, target.userId)
        : Promise.resolve(null),
    ]);
    return {
      username: target.username, displayName: target.displayName, bio: target.bio,
      avatarUrl: target.avatarUrl, coverUrl: target.coverUrl, accountType: target.accountType,
      isPrivate: target.isPrivate, followerCount, followingCount,
      isSelf: requester.id === target.userId, isFollowing: relation !== null,
    };
  }

  async follow(identity: AuthenticatedIdentity, username: string): Promise<void> {
    const [requester, target] = await Promise.all([this.requireFollowWriter(identity), this.requireFollowTarget(username)]);
    this.assertNotSelf(requester.id, target.userId);
    if (!await this.follows.createIfNoBlock(requester.id, target.userId)) {
      throw new NotFoundException('Public profile not found');
    }
  }

  async unfollow(identity: AuthenticatedIdentity, username: string): Promise<void> {
    const [requester, target] = await Promise.all([this.requireFollowWriter(identity), this.requireFollowTarget(username)]);
    this.assertNotSelf(requester.id, target.userId);
    await this.follows.deletePair(requester.id, target.userId);
  }

  listFollowers(identity: AuthenticatedIdentity, username: string, query: FollowListQueryDto): Promise<FollowListResponseDto> {
    return this.list(identity, username, query, 'followers');
  }

  listFollowing(identity: AuthenticatedIdentity, username: string, query: FollowListQueryDto): Promise<FollowListResponseDto> {
    return this.list(identity, username, query, 'following');
  }

  private async list(identity: AuthenticatedIdentity, username: string, query: FollowListQueryDto, direction: 'followers' | 'following'): Promise<FollowListResponseDto> {
    const cursor = query.cursor ? this.decodeCursor(query.cursor) : undefined;
    const [requester, target] = await Promise.all([
      this.users.requireActiveByFirebaseUid(identity.firebaseUid), this.requirePublicProfile(username),
    ]);
    await this.blocks.requireNoBlockBetween(requester.id, target.userId);
    const rows = direction === 'followers'
      ? await this.follows.findFollowers(target.userId, requester.id, query.limit + 1, cursor)
      : await this.follows.findFollowing(target.userId, requester.id, query.limit + 1, cursor);
    const page = rows.slice(0, query.limit);
    const followedIds = requester.userType === UserType.REGISTERED
      ? await this.follows.findFollowedUserIds(requester.id, page.map((row) => row.userId))
      : new Set<string>();
    return {
      items: page.map((row) => ({ username: row.username, displayName: row.displayName,
        avatarUrl: row.avatarUrl, accountType: row.accountType, isFollowing: followedIds.has(row.userId) })),
      nextCursor: rows.length > query.limit && page.length > 0 ? this.encodeCursor(page[page.length - 1]) : null,
    };
  }

  private async requireFollowWriter(identity: AuthenticatedIdentity): Promise<User> {
    const user = await this.users.requireActiveByFirebaseUid(identity.firebaseUid);
    if (user.userType !== UserType.REGISTERED) throw new ForbiddenException('Registration is required to follow users');
    return user;
  }

  private async requireFollowTarget(username: string): Promise<Profile> {
    const profile = await this.requirePublicProfile(username);
    if (profile.user.userType !== UserType.REGISTERED) throw new NotFoundException('Public profile not found');
    return profile;
  }

  private async requirePublicProfile(username: string): Promise<Profile> {
    const normalized = username.trim().toLowerCase();
    if (!USERNAME_PATTERN.test(normalized)) throw new BadRequestException('Username is invalid');
    const profile = await this.profiles.findActiveByUsername(normalized);
    if (!profile) throw new NotFoundException('Public profile not found');
    return profile;
  }

  private assertNotSelf(requesterId: string, targetId: string): void {
    if (requesterId === targetId) throw new BadRequestException('Users cannot follow themselves');
  }

  private encodeCursor(row: FollowListRow): string {
    return Buffer.from(JSON.stringify({ createdAt: row.createdAt.toISOString(), id: row.followId })).toString('base64url');
  }

  private decodeCursor(cursor: string): FollowCursorBoundary {
    try {
      const value: unknown = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
      if (typeof value !== 'object' || value === null) throw new Error('Invalid cursor');
      const record = value as Record<string, unknown>;
      if (typeof record.createdAt !== 'string' || typeof record.id !== 'string' || !UUID_PATTERN.test(record.id)) throw new Error('Invalid cursor');
      const createdAt = new Date(record.createdAt);
      if (Number.isNaN(createdAt.getTime()) || createdAt.toISOString() !== record.createdAt) throw new Error('Invalid cursor');
      return { createdAt, id: record.id };
    } catch {
      throw new BadRequestException('Cursor is invalid');
    }
  }
}
