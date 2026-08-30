import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, DataSource, Repository } from 'typeorm';
import { Follow } from '../entities/follow.entity';
import { UserBlock } from '../entities/user-block.entity';
import { User } from '../entities/user.entity';
import { UserStatus, UserType } from '@islam-sevgisi/shared';

export interface BlockedUserListRow {
  blockId: string;
  createdAt: Date;
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface UserBlockCursorBoundary {
  createdAt: Date;
  id: string;
}

@Injectable()
export class UserBlockRepository {
  constructor(
    @InjectRepository(UserBlock) private readonly repository: Repository<UserBlock>,
    private readonly dataSource: DataSource,
  ) {}

  hasBetween(firstUserId: string, secondUserId: string): Promise<boolean> {
    return this.repository
      .createQueryBuilder('block')
      .where(new Brackets((query) => {
        query.where('block.blocker_user_id = :firstUserId AND block.blocked_user_id = :secondUserId')
          .orWhere('block.blocker_user_id = :secondUserId AND block.blocked_user_id = :firstUserId');
      }))
      .setParameters({ firstUserId, secondUserId })
      .getExists();
  }

  async blockAndRemoveFollows(blockerUserId: string, blockedUserId: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await manager.getRepository(User).createQueryBuilder('user')
        .setLock('pessimistic_write')
        .where('user.id IN (:...userIds)', { userIds: [blockerUserId, blockedUserId].sort() })
        .orderBy('user.id', 'ASC')
        .getMany();
      await manager.getRepository(UserBlock).createQueryBuilder()
        .insert()
        .into(UserBlock)
        .values({ blockerUserId, blockedUserId })
        .orIgnore()
        .execute();
      await manager.getRepository(Follow).createQueryBuilder()
        .delete()
        .where('(follower_user_id = :blockerUserId AND following_user_id = :blockedUserId)')
        .orWhere('(follower_user_id = :blockedUserId AND following_user_id = :blockerUserId)')
        .setParameters({ blockerUserId, blockedUserId })
        .execute();
    });
  }

  async delete(blockerUserId: string, blockedUserId: string): Promise<void> {
    await this.repository.delete({ blockerUserId, blockedUserId });
  }

  findBlockedUsers(blockerUserId: string, limit: number, cursor?: UserBlockCursorBoundary): Promise<BlockedUserListRow[]> {
    const query = this.repository
      .createQueryBuilder('block')
      .innerJoin('block.blockedUser', 'blockedUser')
      .innerJoin('blockedUser.profile', 'profile')
      .select('block.id', 'blockId')
      .addSelect('block.created_at', 'createdAt')
      .addSelect('blockedUser.id', 'userId')
      .addSelect('profile.username', 'username')
      .addSelect('profile.display_name', 'displayName')
      .addSelect('profile.avatar_url', 'avatarUrl')
      .where('block.blocker_user_id = :blockerUserId', { blockerUserId })
      .andWhere('blockedUser.status = :status', { status: UserStatus.ACTIVE })
      .andWhere('blockedUser.user_type = :userType', { userType: UserType.REGISTERED })
      .andWhere('blockedUser.deleted_at IS NULL')
      .orderBy('block.created_at', 'DESC')
      .addOrderBy('block.id', 'DESC')
      .take(limit);
    if (cursor) {
      query.andWhere(
        '(block.created_at < :cursorCreatedAt OR (block.created_at = :cursorCreatedAt AND block.id < :cursorId))',
        { cursorCreatedAt: cursor.createdAt, cursorId: cursor.id },
      );
    }
    return query.getRawMany<BlockedUserListRow>();
  }
}
