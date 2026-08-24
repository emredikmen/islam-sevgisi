import { ReportReason, ReportStatus, ReportTargetType } from '@islam-sevgisi/shared';
import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from './user.entity';

@Entity({ name: 'reports' })
@Check('ck_reports_target_type', `"target_type" IN ('USER', 'POST', 'COMMENT')`)
@Check('ck_reports_reason', `"reason" IN ('SPAM', 'HARASSMENT', 'HATE', 'FALSE_RELIGIOUS_INFORMATION', 'SEXUAL_CONTENT', 'VIOLENCE', 'OTHER')`)
@Check('ck_reports_status', `"status" IN ('PENDING', 'IN_REVIEW', 'RESOLVED', 'REJECTED')`)
@Index('idx_reports_reporter', ['reporterUserId'])
@Index('idx_reports_target', ['targetType', 'targetId'])
@Index('idx_reports_status', ['status'])
@Index('uq_reports_active_duplicate', ['reporterUserId', 'targetType', 'targetId', 'reason'], {
  unique: true,
  where: `"status" IN ('PENDING', 'IN_REVIEW')`,
})
export class Report {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'reporter_user_id', type: 'uuid' }) reporterUserId!: string;
  @Column({ name: 'target_type', type: 'varchar', length: 20 }) targetType!: ReportTargetType;
  @Column({ name: 'target_id', type: 'uuid' }) targetId!: string;
  @Column({ type: 'varchar', length: 50 }) reason!: ReportReason;
  @Column({ type: 'text', nullable: true }) description!: string | null;
  @Column({ type: 'varchar', length: 20, default: ReportStatus.PENDING }) status!: ReportStatus;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @Column({ name: 'reviewed_at', type: 'timestamptz', nullable: true }) reviewedAt!: Date | null;
  @Column({ name: 'reviewed_by_user_id', type: 'uuid', nullable: true }) reviewedByUserId!: string | null;
  @Column({ name: 'assigned_moderator_user_id', type: 'uuid', nullable: true }) assignedModeratorUserId!: string | null;
  @Column({ name: 'resolution_note', type: 'varchar', length: 2000, nullable: true }) resolutionNote!: string | null;
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'reporter_user_id' }) reporterUser!: User;
  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'reviewed_by_user_id' }) reviewedByUser!: User | null;
}
