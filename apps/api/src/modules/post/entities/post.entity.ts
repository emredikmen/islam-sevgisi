import { PostStatus } from '@islam-sevgisi/shared';
import { Check, Column, CreateDateColumn, DeleteDateColumn, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { User } from '../../user/entities/user.entity';
import { PostMedia } from './post-media.entity';

@Entity({ name: 'posts' })
@Check('ck_posts_status', `"status" IN ('ACTIVE', 'DELETED', 'REMOVED')`)
@Index('idx_posts_author_created', ['authorUserId', 'createdAt', 'id'])
export class Post {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'author_user_id', type: 'uuid' }) authorUserId!: string;
  @Column({ type: 'text', nullable: true }) content!: string | null;
  @Column({ type: 'varchar', length: 20, default: PostStatus.ACTIVE }) status!: PostStatus;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt!: Date;
  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true }) deletedAt!: Date | null;
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'author_user_id' }) author!: User;
  @OneToMany(() => PostMedia, (media) => media.post) media?: PostMedia[];
}
