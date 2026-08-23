import { PostMediaType } from '@islam-sevgisi/shared';
import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { Post } from './post.entity';

@Entity({ name: 'post_media' })
@Unique('uq_post_media_sort_order', ['postId', 'sortOrder'])
@Check('ck_post_media_type', `"media_type" IN ('IMAGE', 'VIDEO')`)
@Check('ck_post_media_sort_order', '"sort_order" >= 0')
@Index('idx_post_media_post', ['postId'])
export class PostMedia {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'post_id', type: 'uuid' }) postId!: string;
  @Column({ name: 'media_type', type: 'varchar', length: 20 }) mediaType!: PostMediaType;
  @Column({ name: 'storage_key', type: 'varchar', length: 1024 }) storageKey!: string;
  @Column({ name: 'mime_type', type: 'varchar', length: 255, nullable: true }) mimeType!: string | null;
  @Column({ type: 'integer', nullable: true }) width!: number | null;
  @Column({ type: 'integer', nullable: true }) height!: number | null;
  @Column({ name: 'duration_ms', type: 'integer', nullable: true }) durationMs!: number | null;
  @Column({ name: 'sort_order', type: 'integer' }) sortOrder!: number;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @ManyToOne(() => Post, (post) => post.media, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'post_id' }) post!: Post;
}
