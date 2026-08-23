import { MediaUploadStatus, PostMediaType } from '@islam-sevgisi/shared';
import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from '../../user/entities/user.entity';

@Entity({ name: 'media_uploads' })
@Check('ck_media_uploads_type', `"media_type" IN ('IMAGE', 'VIDEO')`)
@Check('ck_media_uploads_status', `"status" IN ('PENDING', 'READY', 'ATTACHED', 'ABORTED')`)
@Check('ck_media_uploads_expected_size', '"expected_size_bytes" > 0')
@Check('ck_media_uploads_actual_size', '"actual_size_bytes" IS NULL OR "actual_size_bytes" > 0')
@Index('uq_media_uploads_storage_key', ['storageKey'], { unique: true })
@Index('idx_media_uploads_owner', ['ownerUserId'])
@Index('idx_media_uploads_status_expires', ['status', 'expiresAt'])
export class MediaUpload {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'owner_user_id', type: 'uuid' }) ownerUserId!: string;
  @Column({ name: 'storage_key', type: 'varchar', length: 1024 }) storageKey!: string;
  @Column({ name: 'media_type', type: 'varchar', length: 20 }) mediaType!: PostMediaType;
  @Column({ name: 'mime_type', type: 'varchar', length: 255 }) mimeType!: string;
  @Column({ name: 'expected_size_bytes', type: 'bigint', transformer: { to: (value: number) => value, from: (value: string) => Number(value) } }) expectedSizeBytes!: number;
  @Column({ name: 'actual_size_bytes', type: 'bigint', nullable: true, transformer: { to: (value: number | null) => value, from: (value: string | null) => value === null ? null : Number(value) } }) actualSizeBytes!: number | null;
  @Column({ type: 'varchar', length: 20, default: MediaUploadStatus.PENDING }) status!: MediaUploadStatus;
  @Column({ name: 'expires_at', type: 'timestamptz' }) expiresAt!: Date;
  @Column({ name: 'completed_at', type: 'timestamptz', nullable: true }) completedAt!: Date | null;
  @Column({ name: 'attached_at', type: 'timestamptz', nullable: true }) attachedAt!: Date | null;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'owner_user_id' }) owner!: User;
}
