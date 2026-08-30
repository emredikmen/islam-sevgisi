import { DataSource, EntityManager, Repository } from 'typeorm';
import { UserBlock } from '../entities/user-block.entity';
import { UserBlockRepository } from './user-block.repository';

describe('UserBlockRepository transaction', () => {
  it('creates the block and deletes both follow directions in one transaction', async () => {
    const insertBuilder = chainBuilder();
    const deleteBuilder = chainBuilder();
    const lockBuilder = chainBuilder();
    const manager = {
      getRepository: jest.fn().mockReturnValueOnce({ createQueryBuilder: () => lockBuilder })
        .mockReturnValueOnce({ createQueryBuilder: () => insertBuilder })
        .mockReturnValueOnce({ createQueryBuilder: () => deleteBuilder }),
    } as unknown as EntityManager;
    const transaction = jest.fn(async (work: (value: EntityManager) => Promise<void>) => work(manager));
    const service = new UserBlockRepository({} as Repository<UserBlock>, { transaction } as unknown as DataSource);

    await service.blockAndRemoveFollows('a', 'b');

    expect(transaction).toHaveBeenCalledTimes(1);
    expect(lockBuilder.setLock).toHaveBeenCalledWith('pessimistic_write');
    expect(insertBuilder.orIgnore).toHaveBeenCalled();
    expect(deleteBuilder.where).toHaveBeenCalledWith('(follower_user_id = :blockerUserId AND following_user_id = :blockedUserId)');
    expect(deleteBuilder.orWhere).toHaveBeenCalledWith('(follower_user_id = :blockedUserId AND following_user_id = :blockerUserId)');
    expect(deleteBuilder.setParameters).toHaveBeenCalledWith({ blockerUserId: 'a', blockedUserId: 'b' });
  });

  it('lists only blocks owned by the requester with deterministic ordering and public fields', async () => {
    const builder = chainBuilder();
    const repository = { createQueryBuilder: jest.fn(() => builder) } as unknown as Repository<UserBlock>;
    const service = new UserBlockRepository(repository, {} as DataSource);
    await service.findBlockedUsers('actor-id', 21, { createdAt: new Date('2026-01-01T00:00:00.000Z'), id: 'block-id' });
    expect(builder.where).toHaveBeenCalledWith('block.blocker_user_id = :blockerUserId', { blockerUserId: 'actor-id' });
    expect(builder.orderBy).toHaveBeenCalledWith('block.created_at', 'DESC');
    expect(builder.addOrderBy).toHaveBeenCalledWith('block.id', 'DESC');
    expect(builder.take).toHaveBeenCalledWith(21);
    expect(builder.addSelect).toHaveBeenCalledWith('blockedUser.id', 'userId');
    expect(builder.addSelect).toHaveBeenCalledWith('profile.username', 'username');
    expect(builder.addSelect).toHaveBeenCalledWith('profile.display_name', 'displayName');
    expect(builder.addSelect).toHaveBeenCalledWith('profile.avatar_url', 'avatarUrl');
  });
});

function chainBuilder(): Record<string, jest.Mock> {
  const builder: Record<string, jest.Mock> = {};
  for (const method of ['insert', 'into', 'values', 'orIgnore', 'delete', 'where', 'orWhere', 'andWhere', 'setParameters', 'setLock', 'orderBy', 'addOrderBy', 'innerJoin', 'select', 'addSelect', 'take']) {
    builder[method] = jest.fn(() => builder);
  }
  builder.execute = jest.fn(async () => undefined);
  builder.getMany = jest.fn(async () => []);
  builder.getRawMany = jest.fn(async () => []);
  return builder;
}
