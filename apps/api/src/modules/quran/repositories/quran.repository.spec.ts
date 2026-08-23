import { Repository } from 'typeorm';
import { QuranAyah, QuranBookmark, QuranProgress, QuranSurah, QuranTranslationSource } from '../entities/quran.entities';
import { QuranRepository } from './quran.repository';

describe('QuranRepository', () => {
  it('orders joined bookmark entities by mapped property paths', async () => {
    const query = queryBuilder();
    const bookmarks = { createQueryBuilder: jest.fn().mockReturnValue(query) } as unknown as Repository<QuranBookmark>;
    const unused = {} as Repository<never>;
    const repository = new QuranRepository(
      unused as Repository<QuranSurah>,
      unused as Repository<QuranAyah>,
      unused as Repository<QuranTranslationSource>,
      unused as Repository<QuranProgress>,
      bookmarks,
    );

    await repository.listBookmarks('user-id', 20);

    expect(query.orderBy).toHaveBeenCalledWith('bookmark.createdAt', 'DESC');
    expect(query.addOrderBy).toHaveBeenCalledWith('bookmark.id', 'DESC');
    expect(query.take).toHaveBeenCalledWith(21);
  });
});

function queryBuilder() {
  const query = {
    leftJoinAndSelect: jest.fn(),
    where: jest.fn(),
    orderBy: jest.fn(),
    addOrderBy: jest.fn(),
    take: jest.fn(),
    getMany: jest.fn().mockResolvedValue([]),
  };
  for (const method of ['leftJoinAndSelect', 'where', 'orderBy', 'addOrderBy', 'take'] as const) {
    query[method].mockReturnValue(query);
  }
  return query;
}
