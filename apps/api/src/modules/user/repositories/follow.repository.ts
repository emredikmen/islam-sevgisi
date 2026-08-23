import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { AccountType, UserStatus } from '@islam-sevgisi/shared';
import { Follow } from '../entities/follow.entity';
import { UserBlock } from '../entities/user-block.entity';
import { User } from '../entities/user.entity';

export interface FollowListRow {
  followId: string;
  createdAt: Date;
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  accountType: AccountType;
}

export interface FollowCursorBoundary {
  createdAt: Date;
  id: string;
}

@Injectable()
export class FollowRepository {
  constructor(
    @InjectRepository(Follow) private readonly repository: Repository<Follow>,
    private readonly dataSource: DataSource,
  ) {}

  async createIfNoBlock(followerUserId: string, followingUserId: string): Promise<boolean> {
    return this.dataSource.transaction(async (manager) => {
      await manager.getRepository(User).createQueryBuilder('user')
        .setLock('pessimistic_write')
        .where('user.id IN (:...userIds)', { userIds: [followerUserId, followingUserId].sort() })
        .orderBy('user.id', 'ASC')
        .getMany();
      const hasBlock = await manager.getRepository(UserBlock).createQueryBuilder('block')
        .where('(block.blocker_user_id = :followerUserId AND block.blocked_user_id = :followingUserId)')
        .orWhere('(block.blocker_user_id = :followingUserId AND block.blocked_user_id = :followerUserId)')
        .setParameters({ followerUserId, followingUserId })
        .getExists();
      if (hasBlock) return false;
      await manager.getRepository(Follow).createQueryBuilder()
        .insert().into(Follow).values({ followerUserId, followingUserId }).orIgnore().execute();
      return true;
    });
  }

  findPair(followerUserId: string, followingUserId: string): Promise<Follow | null> {
    return this.repository.findOneBy({ followerUserId, followingUserId });
  }

  async deletePair(followerUserId: string, followingUserId: string): Promise<void> {
    await this.repository.delete({ followerUserId, followingUserId });
  }

  countFollowers(userId: string): Promise<number> { return this.repository.countBy({ followingUserId: userId }); }
  countFollowing(userId: string): Promise<number> { return this.repository.countBy({ followerUserId: userId }); }

  async findFollowedUserIds(followerUserId: string, candidateUserIds: string[]): Promise<Set<string>> {
    if (candidateUserIds.length === 0) return new Set();
    const rows = await this.repository
      .createQueryBuilder('follow')
      .select('follow.following_user_id', 'userId')
      .where('follow.follower_user_id = :followerUserId', { followerUserId })
      .andWhere('follow.following_user_id IN (:...candidateUserIds)', { candidateUserIds })
      .getRawMany<{ userId: string }>();
    return new Set(rows.map((row) => row.userId));
  }

  findFollowers(userId: string, requesterUserId: string, limit: number, cursor?: FollowCursorBoundary): Promise<FollowListRow[]> {
    return this.findList('followers', userId, requesterUserId, limit, cursor);
  }

  findFollowing(userId: string, requesterUserId: string, limit: number, cursor?: FollowCursorBoundary): Promise<FollowListRow[]> {
    return this.findList('following', userId, requesterUserId, limit, cursor);
  }

  private async findList(
    direction: 'followers' | 'following',
    userId: string,
    requesterUserId: string,
    limit: number,
    cursor?: FollowCursorBoundary,
  ): Promise<FollowListRow[]> {
    const listedRelation = direction === 'followers' ? 'follow.followerUser' : 'follow.followingUser';
    const ownerColumn = direction === 'followers' ? 'follow.following_user_id' : 'follow.follower_user_id';
    const query = this.repository
      .createQueryBuilder('follow')
      .innerJoin(listedRelation, 'listedUser')
      .innerJoin('listedUser.profile', 'profile')
      .select('follow.id', 'followId')
      .addSelect('follow.created_at', 'createdAt')
      .addSelect('listedUser.id', 'userId')
      .addSelect('profile.username', 'username')
      .addSelect('profile.display_name', 'displayName')
      .addSelect('profile.avatar_url', 'avatarUrl')
      .addSelect('profile.account_type', 'accountType')
      .where(`${ownerColumn} = :userId`, { userId })
      .andWhere('listedUser.status = :status', { status: UserStatus.ACTIVE })
      .andWhere('listedUser.deleted_at IS NULL')
      .andWhere(`NOT EXISTS (
        SELECT 1 FROM user_blocks blocked_relation
        WHERE (blocked_relation.blocker_user_id = :requesterUserId AND blocked_relation.blocked_user_id = listedUser.id)
           OR (blocked_relation.blocker_user_id = listedUser.id AND blocked_relation.blocked_user_id = :requesterUserId)
      )`, { requesterUserId })
      .orderBy('follow.created_at', 'DESC')
      .addOrderBy('follow.id', 'DESC')
      .take(limit);

    if (cursor) {
      query.andWhere(
        '(follow.created_at < :cursorCreatedAt OR (follow.created_at = :cursorCreatedAt AND follow.id < :cursorId))',
        { cursorCreatedAt: cursor.createdAt, cursorId: cursor.id },
      );
    }

    return query.getRawMany<FollowListRow>();
  }
}
