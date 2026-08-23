import { DataSource, EntityManager, Repository } from 'typeorm';
import { Follow } from '../entities/follow.entity';
import { FollowRepository } from './follow.repository';

describe('FollowRepository block serialization', () => {
  it.each([true, false])('serializes follow with block state=%s', async (hasBlock) => {
    const lockBuilder = chainBuilder();
    const blockBuilder = chainBuilder();
    blockBuilder.getExists.mockResolvedValue(hasBlock);
    const insertBuilder = chainBuilder();
    const manager = {
      getRepository: jest.fn().mockReturnValueOnce({ createQueryBuilder: () => lockBuilder })
        .mockReturnValueOnce({ createQueryBuilder: () => blockBuilder })
        .mockReturnValueOnce({ createQueryBuilder: () => insertBuilder }),
    } as unknown as EntityManager;
    const transaction = jest.fn(async (work: (value: EntityManager) => Promise<boolean>) => work(manager));
    const repository = new FollowRepository({} as Repository<Follow>, { transaction } as unknown as DataSource);

    await expect(repository.createIfNoBlock('a', 'b')).resolves.toBe(!hasBlock);
    expect(lockBuilder.setLock).toHaveBeenCalledWith('pessimistic_write');
    if (hasBlock) expect(insertBuilder.execute).not.toHaveBeenCalled();
    else expect(insertBuilder.execute).toHaveBeenCalled();
  });
});

function chainBuilder(): Record<string, jest.Mock> {
  const builder: Record<string, jest.Mock> = {};
  for (const method of ['setLock', 'where', 'orderBy', 'orWhere', 'setParameters', 'insert', 'into', 'values', 'orIgnore']) {
    builder[method] = jest.fn(() => builder);
  }
  builder.getMany = jest.fn(async () => []);
  builder.getExists = jest.fn(async () => false);
  builder.execute = jest.fn(async () => undefined);
  return builder;
}
