import { AccountType, PostStatus, UserStatus } from '@islam-sevgisi/shared';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, DeepPartial, Repository, SelectQueryBuilder } from 'typeorm';
import { User } from '../../user/entities/user.entity';
import { UserBlock } from '../../user/entities/user-block.entity';
import { Profile } from '../../user/entities/profile.entity';
import { PostBookmark } from '../entities/post-bookmark.entity';
import { PostLike } from '../entities/post-like.entity';
import { Post } from '../entities/post.entity';

export interface PostRow {
  id: string; authorUserId: string; content: string | null; createdAt: Date;
  username: string; displayName: string; avatarUrl: string | null; accountType: AccountType;
  likeCount: string; isLiked: boolean; isBookmarked: boolean;
  cursorCreatedAt?: Date; cursorId?: string;
}
export interface PostCursor { createdAt: Date; id: string; }

@Injectable()
export class PostRepository {
  constructor(@InjectRepository(Post) private readonly repository: Repository<Post>, private readonly dataSource: DataSource) {}
  create(input: DeepPartial<Post>): Post { return this.repository.create(input); }
  save(post: Post): Promise<Post> { return this.repository.save(post); }

  findVisibleById(postId: string, requesterUserId: string): Promise<PostRow | undefined> {
    return this.publicQuery(requesterUserId).andWhere('post.id = :postId', { postId }).getRawOne<PostRow>();
  }

  findReportableById(postId: string): Promise<PostRow | undefined> {
    return this.publicQuery(null, false).andWhere('post.id = :postId', { postId }).getRawOne<PostRow>();
  }

  findByAuthor(authorUserId: string, requesterUserId: string, limit: number, cursor?: PostCursor): Promise<PostRow[]> {
    const query = this.publicQuery(requesterUserId).andWhere('post.author_user_id = :authorUserId', { authorUserId });
    this.applyCursor(query, cursor, 'post.created_at', 'post.id');
    return query.orderBy('post.created_at', 'DESC').addOrderBy('post.id', 'DESC').take(limit).getRawMany<PostRow>();
  }

  findBookmarks(userId: string, limit: number, cursor?: PostCursor): Promise<PostRow[]> {
    const query = this.publicQuery(userId)
      .innerJoin(PostBookmark, 'bookmark', 'bookmark.post_id = post.id AND bookmark.user_id = :userId', { userId })
      .addSelect('bookmark.created_at', 'cursorCreatedAt').addSelect('bookmark.id', 'cursorId');
    this.applyCursor(query, cursor, 'bookmark.created_at', 'bookmark.id');
    return query.orderBy('bookmark.created_at', 'DESC').addOrderBy('bookmark.id', 'DESC').take(limit).getRawMany<PostRow>();
  }

  findHomeFeed(userId: string, limit: number, cursor?: PostCursor): Promise<PostRow[]> {
    const query = this.publicQuery(userId, true, true).andWhere(`(
      post.author_user_id = :userId
      OR EXISTS (SELECT 1 FROM follows feed_follow
        WHERE feed_follow.follower_user_id = :userId
          AND feed_follow.following_user_id = post.author_user_id)
    )`, { userId });
    this.applyCursor(query, cursor, 'post.created_at', 'post.id');
    return this.applyPostOrder(query, limit).getRawMany<PostRow>();
  }

  findExplore(userId: string, includePersonalState: boolean, limit: number, cursor?: PostCursor): Promise<PostRow[]> {
    const query = this.publicQuery(userId, true, includePersonalState);
    this.applyCursor(query, cursor, 'post.created_at', 'post.id');
    return this.applyPostOrder(query, limit).getRawMany<PostRow>();
  }

  async addInteraction(kind: 'like' | 'bookmark', postId: string, userId: string, authorUserId: string): Promise<boolean> {
    return this.dataSource.transaction(async (manager) => {
      const post = await manager.getRepository(Post).createQueryBuilder('post').setLock('pessimistic_write')
        .where('post.id = :postId AND post.status = :status AND post.deleted_at IS NULL', { postId, status: PostStatus.ACTIVE }).getOne();
      if (!post) return false;
      const lockedUsers = await manager.getRepository(User).createQueryBuilder('user').setLock('pessimistic_write')
        .where('user.id IN (:...userIds)', { userIds: [userId, authorUserId].sort() }).orderBy('user.id', 'ASC').getMany();
      const author = lockedUsers.find((user) => user.id === authorUserId);
      if (!author || author.status !== UserStatus.ACTIVE || author.deletedAt !== null) return false;
      if (!await manager.getRepository(Profile).exist({ where: { userId: authorUserId } })) return false;
      const blocked = await manager.getRepository(UserBlock).createQueryBuilder('block')
        .where('(block.blocker_user_id = :userId AND block.blocked_user_id = :authorUserId)')
        .orWhere('(block.blocker_user_id = :authorUserId AND block.blocked_user_id = :userId)')
        .setParameters({ userId, authorUserId }).getExists();
      if (blocked) return false;
      const entity = kind === 'like' ? PostLike : PostBookmark;
      await manager.getRepository(entity).createQueryBuilder().insert().into(entity)
        .values({ postId, userId }).orIgnore().execute();
      return true;
    });
  }

  async deleteInteraction(kind: 'like' | 'bookmark', postId: string, userId: string): Promise<void> {
    const entity = kind === 'like' ? PostLike : PostBookmark;
    await this.dataSource.getRepository(entity).delete({ postId, userId });
  }

  async softDelete(postId: string, authorUserId: string): Promise<boolean> {
    const now = new Date();
    const result = await this.repository.update(
      { id: postId, authorUserId, status: PostStatus.ACTIVE },
      { status: PostStatus.DELETED, deletedAt: now, updatedAt: now },
    );
    return (result.affected ?? 0) > 0;
  }

  private publicQuery(requesterUserId: string | null, applyBlock = true, includePersonalState = true): SelectQueryBuilder<Post> {
    const personalStateUserId = includePersonalState ? requesterUserId : null;
    const query = this.repository.createQueryBuilder('post')
      .innerJoin('post.author', 'author').innerJoin('author.profile', 'profile')
      .select('post.id', 'id').addSelect('post.author_user_id', 'authorUserId')
      .addSelect('post.content', 'content').addSelect('post.created_at', 'createdAt')
      .addSelect('profile.username', 'username').addSelect('profile.display_name', 'displayName')
      .addSelect('profile.avatar_url', 'avatarUrl').addSelect('profile.account_type', 'accountType')
      .addSelect('(SELECT COUNT(*) FROM post_likes counted_like WHERE counted_like.post_id = post.id)', 'likeCount')
      .addSelect(personalStateUserId ? 'EXISTS(SELECT 1 FROM post_likes own_like WHERE own_like.post_id = post.id AND own_like.user_id = :requesterUserId)' : 'FALSE', 'isLiked')
      .addSelect(personalStateUserId ? 'EXISTS(SELECT 1 FROM post_bookmarks own_bookmark WHERE own_bookmark.post_id = post.id AND own_bookmark.user_id = :requesterUserId)' : 'FALSE', 'isBookmarked')
      .where('post.status = :postStatus AND post.deleted_at IS NULL', { postStatus: PostStatus.ACTIVE })
      .andWhere('author.status = :authorStatus AND author.deleted_at IS NULL', { authorStatus: UserStatus.ACTIVE });
    if (requesterUserId) query.setParameter('requesterUserId', requesterUserId);
    if (applyBlock && requesterUserId) query.andWhere(`NOT EXISTS (SELECT 1 FROM user_blocks blocked_relation
      WHERE (blocked_relation.blocker_user_id = :requesterUserId AND blocked_relation.blocked_user_id = post.author_user_id)
         OR (blocked_relation.blocker_user_id = post.author_user_id AND blocked_relation.blocked_user_id = :requesterUserId))`);
    return query;
  }

  private applyPostOrder(query: SelectQueryBuilder<Post>, limit: number): SelectQueryBuilder<Post> {
    return query.orderBy('post.created_at', 'DESC').addOrderBy('post.id', 'DESC').take(limit);
  }

  private applyCursor(query: SelectQueryBuilder<Post>, cursor: PostCursor | undefined, dateColumn: string, idColumn: string): void {
    if (cursor) query.andWhere(`(${dateColumn} < :cursorCreatedAt OR (${dateColumn} = :cursorCreatedAt AND ${idColumn} < :cursorId))`,
      { cursorCreatedAt: cursor.createdAt, cursorId: cursor.id });
  }
}
