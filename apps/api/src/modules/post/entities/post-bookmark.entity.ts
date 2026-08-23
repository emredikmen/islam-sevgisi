import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { User } from '../../user/entities/user.entity';
import { Post } from './post.entity';

@Entity({ name: 'post_bookmarks' })
@Unique('uq_post_bookmarks_pair', ['userId', 'postId'])
@Index('idx_post_bookmarks_user_created', ['userId', 'createdAt', 'id'])
@Index('idx_post_bookmarks_post', ['postId'])
export class PostBookmark {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'post_id', type: 'uuid' }) postId!: string;
  @Column({ name: 'user_id', type: 'uuid' }) userId!: string;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @ManyToOne(() => Post, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'post_id' }) post!: Post;
  @ManyToOne(() => User, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'user_id' }) user!: User;
}
