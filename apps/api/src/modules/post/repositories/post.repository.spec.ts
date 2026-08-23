/* eslint-disable @typescript-eslint/unbound-method */
import { MediaUploadStatus, PostMediaType } from '@islam-sevgisi/shared';
import { DataSource, EntityManager, Repository, SelectQueryBuilder } from 'typeorm';
import { MediaUpload } from '../../media/entities/media-upload.entity';
import { PostMedia } from '../entities/post-media.entity';
import { MediaAttachmentError } from '../media-attachment.error';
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

describe('PostRepository media attachment transaction', () => {
  it('locks uploads and atomically transfers server metadata in client sort order', async () => {
    const first = makeUpload('33333333-3333-4333-8333-333333333333', PostMediaType.IMAGE);
    const second = makeUpload('22222222-2222-4222-8222-222222222222', PostMediaType.VIDEO);
    const fixture = makeTransactionFixture([second, first]);
    const result = await fixture.repository.createWithMedia(USER_ID, null, [first.id, second.id]);
    expect(result.id).toBe(CURSOR_ID); expect(fixture.uploadQuery.setLock).toHaveBeenCalledWith('pessimistic_write');
    expect(fixture.mediaRepository.save).toHaveBeenCalledWith([
      expect.objectContaining({ storageKey: first.storageKey, mediaType: PostMediaType.IMAGE, sortOrder: 0 }),
      expect.objectContaining({ storageKey: second.storageKey, mediaType: PostMediaType.VIDEO, sortOrder: 1 }),
    ]);
    expect(first.status).toBe(MediaUploadStatus.ATTACHED); expect(second.status).toBe(MediaUploadStatus.ATTACHED);
  });

  it('fails before post persistence when an upload is not READY', async () => {
    const fixture = makeTransactionFixture([makeUpload(CURSOR_ID, PostMediaType.IMAGE, { status: MediaUploadStatus.PENDING })]);
    await expect(fixture.repository.createWithMedia(USER_ID, 'text', [CURSOR_ID])).rejects.toEqual(expect.objectContaining({ failure: 'NOT_READY' }));
    expect(fixture.postRepository.save).not.toHaveBeenCalled(); expect(fixture.mediaRepository.save).not.toHaveBeenCalled();
  });

  it('prevents reuse after the first attachment state transition', async () => {
    const upload = makeUpload(CURSOR_ID, PostMediaType.IMAGE); const fixture = makeTransactionFixture([upload]);
    await fixture.repository.createWithMedia(USER_ID, null, [CURSOR_ID]);
    await expect(fixture.repository.createWithMedia(USER_ID, null, [CURSOR_ID])).rejects.toBeInstanceOf(MediaAttachmentError);
    expect(fixture.postRepository.save).toHaveBeenCalledTimes(1);
  });

  it('rejects another owner without exposing the upload', async () => {
    const fixture = makeTransactionFixture([makeUpload(CURSOR_ID, PostMediaType.IMAGE, { ownerUserId: '99999999-9999-4999-8999-999999999999' })]);
    await expect(fixture.repository.createWithMedia(USER_ID, null, [CURSOR_ID])).rejects.toEqual(expect.objectContaining({ failure: 'NOT_FOUND' }));
  });

  it('rejects more than one video inside the locked transaction', async () => {
    const secondId = '33333333-3333-4333-8333-333333333333';
    const fixture = makeTransactionFixture([makeUpload(CURSOR_ID, PostMediaType.VIDEO), makeUpload(secondId, PostMediaType.VIDEO)]);
    await expect(fixture.repository.createWithMedia(USER_ID, null, [CURSOR_ID, secondId])).rejects.toEqual(expect.objectContaining({ failure: 'TOO_MANY_VIDEOS' }));
  });
});

function makeQueryBuilder(): jest.Mocked<SelectQueryBuilder<Post>> {
  const query = {} as jest.Mocked<SelectQueryBuilder<Post>>;
  for (const method of ['innerJoin', 'select', 'addSelect', 'where', 'andWhere', 'setParameter', 'orderBy', 'addOrderBy', 'take'] as const) {
    query[method] = jest.fn(() => query) as never;
  }
  query.getRawMany = jest.fn().mockResolvedValue([]);
  return query;
}

function makeUpload(id: string, mediaType: PostMediaType, overrides: Partial<MediaUpload> = {}): MediaUpload {
  return Object.assign(new MediaUpload(), { id, ownerUserId: USER_ID, storageKey: `media/${id}`, mediaType, mimeType: mediaType === PostMediaType.IMAGE ? 'image/jpeg' : 'video/mp4',
    status: MediaUploadStatus.READY, expiresAt: new Date(Date.now() + 60_000), attachedAt: null, ...overrides });
}

function makeTransactionFixture(uploads: MediaUpload[]) {
  const uploadQuery = { setLock: jest.fn(), where: jest.fn(), orderBy: jest.fn(), getMany: jest.fn(async () => uploads) };
  uploadQuery.setLock.mockReturnValue(uploadQuery); uploadQuery.where.mockReturnValue(uploadQuery); uploadQuery.orderBy.mockReturnValue(uploadQuery);
  const uploadRepository = { createQueryBuilder: jest.fn(() => uploadQuery), save: jest.fn(async (value: MediaUpload[]) => value) };
  const postRepository = { create: jest.fn((value: Partial<Post>) => Object.assign(new Post(), value)), save: jest.fn(async (value: Post) => Object.assign(value, { id: CURSOR_ID })) };
  const mediaRepository = { create: jest.fn((value: Partial<PostMedia>) => Object.assign(new PostMedia(), value)), save: jest.fn(async (value: PostMedia[]) => value) };
  const manager = { getRepository: jest.fn((entity: typeof MediaUpload | typeof Post | typeof PostMedia) => {
    if (entity === MediaUpload) return uploadRepository; if (entity === Post) return postRepository; return mediaRepository;
  }) } as unknown as EntityManager;
  const dataSource = { transaction: jest.fn(async (work: (manager: EntityManager) => Promise<Post>) => work(manager)) } as unknown as DataSource;
  const repository = new PostRepository({} as Repository<Post>, dataSource);
  return { repository, uploadQuery, uploadRepository, postRepository, mediaRepository };
}
