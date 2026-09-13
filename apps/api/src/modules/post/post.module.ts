import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { UserModule } from '../user/user.module';
import { StorageModule } from '../storage/storage.module';
import { BookmarksController } from './controllers/bookmarks.controller';
import { ExploreController } from './controllers/explore.controller';
import { FeedController } from './controllers/feed.controller';
import { PostsController } from './controllers/posts.controller';
import { CommentsController } from './controllers/comments.controller';
import { UserPostsController } from './controllers/user-posts.controller';
import { PostBookmark } from './entities/post-bookmark.entity';
import { PostLike } from './entities/post-like.entity';
import { PostMedia } from './entities/post-media.entity';
import { Post } from './entities/post.entity';
import { PostRepository } from './repositories/post.repository';
import { CommentRepository } from './repositories/comment.repository';
import { PostService } from './services/post.service';
import { CommentService } from './services/comment.service';

@Module({
  imports: [AuthModule, UserModule, StorageModule, TypeOrmModule.forFeature([Post, PostMedia, PostLike, PostBookmark])],
  controllers: [PostsController, CommentsController, UserPostsController, BookmarksController, FeedController, ExploreController],
  providers: [PostRepository, CommentRepository, PostService, CommentService],
})
export class PostModule {}
