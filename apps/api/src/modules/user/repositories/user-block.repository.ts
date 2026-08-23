import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, DataSource, Repository } from 'typeorm';
import { Follow } from '../entities/follow.entity';
import { UserBlock } from '../entities/user-block.entity';
import { User } from '../entities/user.entity';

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
}
