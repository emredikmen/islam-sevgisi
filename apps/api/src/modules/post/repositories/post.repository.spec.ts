/* eslint-disable @typescript-eslint/unbound-method */
import { DataSource, Repository, SelectQueryBuilder } from 'typeorm';
import { Post } from '../entities/post.entity';
import { PostRepository } from './post.repository';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const CURSOR_ID = '22222222-2222-4222-8222-222222222222';
const CREATED_AT = new Date('2026-08-23T10:00:00.000Z');

describe('PostRepository feed queries', () => {
  let ormRepository: jest.Mocked<Repository<Post>>;
  let query: jest.Mocked<SelectQueryBuilder<Post>>;
  let repository: PostRepository;

  beforeEach(() => {
    query = makeQueryBuilder();
    ormRepository = { createQueryBuilder: jest.fn(() => query) } as unknown as jest.Mocked<Repository<Post>>;
    repository = new PostRepository(ormRepository, {} as DataSource);
  });

  it('builds registered home feed in one query without loading following ids', async () => {
    await repository.findHomeFeed(USER_ID, 21);
    expect(ormRepository.createQueryBuilder).toHaveBeenCalledTimes(1);
    expect(query.getRawMany).toHaveBeenCalledTimes(1);
    expect(joinedWhere()).toContain('EXISTS (SELECT 1 FROM follows feed_follow');
    expect(joinedWhere()).toContain('post.author_user_id = :userId');
  });

  it('includes both block directions before pagination', async () => {
    await repository.findExplore(USER_ID, true, 21);
    expect(joinedWhere()).toContain('blocked_relation.blocker_user_id = :requesterUserId');
    expect(joinedWhere()).toContain('blocked_relation.blocked_user_id = :requesterUserId');
    expect(query.andWhere.mock.invocationCallOrder.at(-1)).toBeLessThan(query.take.mock.invocationCallOrder[0] ?? Infinity);
  });

  it.each(['post.status = :postStatus', 'post.deleted_at IS NULL', 'author.status = :authorStatus', 'author.deleted_at IS NULL'])('filters %s in SQL', async (predicate) => {
    await repository.findExplore(USER_ID, true, 21);
    expect(joinedWhere()).toContain(predicate);
  });

  it('requires an author profile through an inner join', async () => {
    await repository.findExplore(USER_ID, true, 21);
    expect(query.innerJoin).toHaveBeenCalledWith('author.profile', 'profile');
  });

  it('orders by created_at and id descending before limit', async () => {
    await repository.findExplore(USER_ID, true, 21);
    expect(query.orderBy).toHaveBeenCalledWith('post.created_at', 'DESC');
    expect(query.addOrderBy).toHaveBeenCalledWith('post.id', 'DESC');
    expect(query.take).toHaveBeenCalledWith(21);
  });

  it('applies a parameterized keyset cursor before ordering and limit', async () => {
    await repository.findExplore(USER_ID, true, 2, { createdAt: CREATED_AT, id: CURSOR_ID });
    expect(query.andWhere).toHaveBeenCalledWith(expect.stringContaining('post.created_at < :cursorCreatedAt'), { cursorCreatedAt: CREATED_AT, cursorId: CURSOR_ID });
  });

  it('projects like count and registered requester state without item queries', async () => {
    await repository.findExplore(USER_ID, true, 21);
    const selections = query.addSelect.mock.calls.map((call) => String(call[0])).join(' ');
    expect(selections).toContain('SELECT COUNT(*) FROM post_likes');
    expect(selections).toContain('EXISTS(SELECT 1 FROM post_likes own_like');
    expect(selections).toContain('EXISTS(SELECT 1 FROM post_bookmarks own_bookmark');
    expect(ormRepository.createQueryBuilder).toHaveBeenCalledTimes(1);
  });

  it('keeps guest interaction state false while retaining requester block filtering', async () => {
    await repository.findExplore(USER_ID, false, 21);
    const selections = query.addSelect.mock.calls.map((call) => String(call[0]));
    expect(selections.filter((selection) => selection === 'FALSE')).toHaveLength(2);
    expect(joinedWhere()).toContain('user_blocks blocked_relation');
  });

  function joinedWhere(): string {
    return [...query.where.mock.calls, ...query.andWhere.mock.calls]
      .map(([condition]) => typeof condition === 'string' ? condition : JSON.stringify(condition))
      .join(' ');
  }
});

function makeQueryBuilder(): jest.Mocked<SelectQueryBuilder<Post>> {
  const query = {} as jest.Mocked<SelectQueryBuilder<Post>>;
  for (const method of ['innerJoin', 'select', 'addSelect', 'where', 'andWhere', 'setParameter', 'orderBy', 'addOrderBy', 'take'] as const) {
    query[method] = jest.fn(() => query) as never;
  }
  query.getRawMany = jest.fn().mockResolvedValue([]);
  return query;
}
