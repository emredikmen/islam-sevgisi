import { DhikrKind, DhikrSourceType, DhikrStatus } from '@islam-sevgisi/shared';
import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { User } from '../../user/entities/user.entity';

@Entity('dhikr_sources')
export class DhikrSource {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ unique: true }) code!: string;
  @Column({ name: 'source_type', type: 'varchar' }) sourceType!: DhikrSourceType;
  @Column() name!: string;
  @Column({ type: 'varchar', nullable: true }) reference!: string | null;
  @Column({ type: 'varchar', nullable: true }) author!: string | null;
  @Column({ type: 'varchar', nullable: true }) publisher!: string | null;
  @Column({ name: 'source_url', type: 'varchar', nullable: true }) sourceUrl!: string | null;
  @Column({ name: 'license_name', type: 'varchar', nullable: true }) licenseName!: string | null;
  @Column({ name: 'license_url', type: 'varchar', nullable: true }) licenseUrl!: string | null;
  @Column({ name: 'attribution_text', type: 'text', nullable: true }) attributionText!: string | null;
  @Column({ type: 'varchar', nullable: true }) version!: string | null;
  @Column({ name: 'is_active', default: true }) isActive!: boolean;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt!: Date;
}

@Entity('dhikrs')
@Index('idx_dhikrs_kind_status', ['kind', 'status'])
@Index('idx_dhikrs_owner_status', ['ownerUserId', 'status'])
export class Dhikr {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ type: 'varchar', nullable: true, unique: true }) code!: string | null;
  @Column({ type: 'varchar' }) kind!: DhikrKind;
  @Column({ name: 'owner_user_id', type: 'uuid', nullable: true }) ownerUserId!: string | null;
  @ManyToOne(() => User) @JoinColumn({ name: 'owner_user_id' }) owner!: User | null;
  @Column({ name: 'source_id', type: 'uuid', nullable: true }) sourceId!: string | null;
  @ManyToOne(() => DhikrSource) @JoinColumn({ name: 'source_id' }) source!: DhikrSource | null;
  @Column() title!: string;
  @Column({ name: 'arabic_text', type: 'varchar', nullable: true }) arabicText!: string | null;
  @Column({ type: 'varchar', nullable: true }) transliteration!: string | null;
  @Column({ name: 'meaning_tr', type: 'varchar', nullable: true }) meaning!: string | null;
  @Column({ type: 'varchar' }) status!: DhikrStatus;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt!: Date;
  @Column({ name: 'deleted_at', type: 'timestamptz', nullable: true }) deletedAt!: Date | null;
}

@Entity('dhikr_goals') @Index(['userId', 'dhikrId'], { unique: true })
export class DhikrGoal {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'user_id', type: 'uuid' }) userId!: string;
  @Column({ name: 'dhikr_id', type: 'uuid' }) dhikrId!: string;
  @Column({ name: 'target_count' }) targetCount!: number;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt!: Date;
}

@Entity('dhikr_progress') @Index(['userId', 'dhikrId'], { unique: true })
export class DhikrProgress {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'user_id', type: 'uuid' }) userId!: string;
  @Column({ name: 'dhikr_id', type: 'uuid' }) dhikrId!: string;
  @Column({ name: 'current_count', type: 'bigint' }) currentCount!: string;
  @Column({ name: 'lifetime_count', type: 'bigint' }) lifetimeCount!: string;
  @Column({ name: 'last_counted_at', type: 'timestamptz', nullable: true }) lastCountedAt!: Date | null;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt!: Date;
}

@Entity('dhikr_count_operations') @Index(['userId', 'operationId'], { unique: true })
export class DhikrCountOperation {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'operation_id', type: 'uuid' }) operationId!: string;
  @Column({ name: 'user_id', type: 'uuid' }) userId!: string;
  @Column({ name: 'dhikr_id', type: 'uuid' }) dhikrId!: string;
  @Column({ name: 'increment_count' }) incrementCount!: number;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
}
