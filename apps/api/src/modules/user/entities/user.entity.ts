import { UserStatus, UserType } from '@islam-sevgisi/shared';
import { Check, Column, CreateDateColumn, DeleteDateColumn, Entity, Index, OneToMany, OneToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Device } from './device.entity';
import { Follow } from './follow.entity';
import { Profile } from './profile.entity';

@Entity({ name: 'users' })
@Check('ck_users_user_type', `"user_type" IN ('GUEST', 'REGISTERED')`)
@Check('ck_users_status', `"status" IN ('ACTIVE', 'SUSPENDED', 'DELETION_PENDING', 'DELETED')`)
@Index('idx_users_status', ['status'])
@Index('idx_users_email', ['email'])
export class User {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'firebase_uid', type: 'varchar', length: 128, unique: true }) firebaseUid!: string;
  @Column({ type: 'varchar', length: 320, nullable: true }) email!: string | null;
  @Column({ name: 'phone_number', type: 'varchar', length: 32, nullable: true }) phoneNumber!: string | null;
  @Column({ name: 'user_type', type: 'varchar', length: 20 }) userType!: UserType;
  @Column({ type: 'varchar', length: 20, default: UserStatus.ACTIVE }) status!: UserStatus;
  @Column({ name: 'last_login_at', type: 'timestamptz', nullable: true }) lastLoginAt!: Date | null;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt!: Date;
  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true }) deletedAt!: Date | null;
  @OneToOne(() => Profile, (profile) => profile.user) profile?: Profile;
  @OneToMany(() => Device, (device) => device.user) devices?: Device[];
  @OneToMany(() => Follow, (follow) => follow.followerUser) following?: Follow[];
  @OneToMany(() => Follow, (follow) => follow.followingUser) followers?: Follow[];
}
