import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, Repository } from 'typeorm';
import { AccountType, UserStatus } from '@islam-sevgisi/shared';
import { Follow } from '../entities/follow.entity';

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
  constructor(@InjectRepository(Follow) private readonly repository: Repository<Follow>) {}

  findPair(followerUserId: string, followingUserId: string): Promise<Follow | null> {
    return this.repository.findOneBy({ followerUserId, followingUserId });
  }

  create(input: DeepPartial<Follow>): Follow { return this.repository.create(input); }
  save(follow: Follow): Promise<Follow> { return this.repository.save(follow); }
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

  findFollowers(userId: string, limit: number, cursor?: FollowCursorBoundary): Promise<FollowListRow[]> {
    return this.findList('followers', userId, limit, cursor);
  }

  findFollowing(userId: string, limit: number, cursor?: FollowCursorBoundary): Promise<FollowListRow[]> {
    return this.findList('following', userId, limit, cursor);
  }

  private async findList(
    direction: 'followers' | 'following',
    userId: string,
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
