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
});

function chainBuilder(): Record<string, jest.Mock> {
  const builder: Record<string, jest.Mock> = {};
  for (const method of ['insert', 'into', 'values', 'orIgnore', 'delete', 'where', 'orWhere', 'setParameters', 'setLock', 'orderBy']) {
    builder[method] = jest.fn(() => builder);
  }
  builder.execute = jest.fn(async () => undefined);
  builder.getMany = jest.fn(async () => []);
  return builder;
}
