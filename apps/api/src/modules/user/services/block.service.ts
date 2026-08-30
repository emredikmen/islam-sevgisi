import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { UserType } from '@islam-sevgisi/shared';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { Profile } from '../entities/profile.entity';
import { BlockedUserListRow, UserBlockCursorBoundary, UserBlockRepository } from '../repositories/user-block.repository';
import { ProfileRepository } from '../repositories/profile.repository';
import { UserService } from './user.service';
import { FollowListQueryDto } from '../dto/follow-list-query.dto';
import { BlockedUserListResponseDto } from '../dto/blocked-user-list-response.dto';

const USERNAME_PATTERN = /^[a-z0-9_]{3,30}$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Injectable()
export class BlockService {
  constructor(
    private readonly blocks: UserBlockRepository,
    private readonly profiles: ProfileRepository,
    private readonly users: UserService,
  ) {}

  hasBlockBetween(firstUserId: string, secondUserId: string): Promise<boolean> {
    return this.blocks.hasBetween(firstUserId, secondUserId);
  }

  async requireNoBlockBetween(firstUserId: string, secondUserId: string): Promise<void> {
    if (await this.hasBlockBetween(firstUserId, secondUserId)) {
      throw new NotFoundException('Public profile not found');
    }
  }

  async block(identity: AuthenticatedIdentity, username: string): Promise<void> {
    const [requester, target] = await Promise.all([
      this.requireBlockWriter(identity), this.requireRegisteredTarget(username),
    ]);
    this.assertNotSelf(requester.id, target.userId);
    await this.blocks.blockAndRemoveFollows(requester.id, target.userId);
  }

  async unblock(identity: AuthenticatedIdentity, username: string): Promise<void> {
    const [requester, target] = await Promise.all([
      this.requireBlockWriter(identity), this.requireRegisteredTarget(username),
    ]);
    this.assertNotSelf(requester.id, target.userId);
    await this.blocks.delete(requester.id, target.userId);
  }

  async listBlockedUsers(identity: AuthenticatedIdentity, query: FollowListQueryDto): Promise<BlockedUserListResponseDto> {
    const requester = await this.requireBlockWriter(identity);
    const cursor = query.cursor ? this.decodeCursor(query.cursor) : undefined;
    const rows = await this.blocks.findBlockedUsers(requester.id, query.limit + 1, cursor);
    const page = rows.slice(0, query.limit);
    return {
      items: page.map(({ userId, username, displayName, avatarUrl }) => ({ userId, username, displayName, avatarUrl })),
      nextCursor: rows.length > query.limit && page.length > 0 ? this.encodeCursor(page[page.length - 1]) : null,
    };
  }

  private async requireBlockWriter(identity: AuthenticatedIdentity) {
    const user = await this.users.requireActiveByFirebaseUid(identity.firebaseUid);
    if (user.userType !== UserType.REGISTERED) {
      throw new ForbiddenException('Registration is required to block users');
    }
    return user;
  }

  private async requireRegisteredTarget(username: string): Promise<Profile> {
    const normalized = username.trim().toLowerCase();
    if (!USERNAME_PATTERN.test(normalized)) throw new BadRequestException('Username is invalid');
    const profile = await this.profiles.findActiveByUsername(normalized);
    if (!profile || profile.user.userType !== UserType.REGISTERED) {
      throw new NotFoundException('Public profile not found');
    }
    return profile;
  }

  private assertNotSelf(requesterId: string, targetId: string): void {
    if (requesterId === targetId) throw new BadRequestException('Users cannot block themselves');
  }

  private encodeCursor(row: BlockedUserListRow): string {
    return Buffer.from(JSON.stringify({ createdAt: row.createdAt.toISOString(), id: row.blockId })).toString('base64url');
  }

  private decodeCursor(cursor: string): UserBlockCursorBoundary {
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
