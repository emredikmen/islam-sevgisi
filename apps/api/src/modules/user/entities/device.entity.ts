import { DevicePlatform } from '@islam-sevgisi/shared';
import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique, UpdateDateColumn } from 'typeorm';
import { User } from './user.entity';

@Entity({ name: 'devices' })
@Unique('uq_devices_user_device', ['userId', 'deviceUuid'])
@Check('ck_devices_platform', `"platform" IN ('IOS', 'ANDROID', 'WEB')`)
@Index('idx_devices_user_id', ['userId'])
@Index('idx_devices_push_token', ['pushToken'])
export class Device {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'user_id', type: 'uuid' }) userId!: string;
  @Column({ name: 'device_uuid', type: 'varchar', length: 128 }) deviceUuid!: string;
  @Column({ type: 'varchar', length: 20 }) platform!: DevicePlatform;
  @Column({ name: 'push_token', type: 'varchar', length: 512, nullable: true }) pushToken!: string | null;
  @Column({ name: 'app_version', type: 'varchar', length: 50, nullable: true }) appVersion!: string | null;
  @Column({ name: 'os_version', type: 'varchar', length: 50, nullable: true }) osVersion!: string | null;
  @Column({ name: 'last_active_at', type: 'timestamptz', nullable: true }) lastActiveAt!: Date | null;
  @Column({ type: 'varchar', length: 20, default: 'FCM' }) provider!: 'FCM';
  @Column({ type: 'varchar', length: 20, default: 'ACTIVE' }) status!: 'ACTIVE' | 'INACTIVE';
  @Column({ name: 'last_seen_at', type: 'timestamptz', nullable: true }) lastSeenAt!: Date | null;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt!: Date;
  @ManyToOne(() => User, (user) => user.devices, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' }) user!: User;
}
