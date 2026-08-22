import { AccountType } from '@islam-sevgisi/shared';
import { Check, Column, CreateDateColumn, Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { User } from './user.entity';

@Entity({ name: 'profiles' })
@Check('ck_profiles_account_type', `"account_type" IN ('STANDARD', 'VERIFIED', 'OFFICIAL')`)
export class Profile {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'user_id', type: 'uuid', unique: true }) userId!: string;
  @Column({ type: 'varchar', length: 50, unique: true }) username!: string;
  @Column({ name: 'display_name', type: 'varchar', length: 100 }) displayName!: string;
  @Column({ type: 'text', nullable: true }) bio!: string | null;
  @Column({ name: 'avatar_url', type: 'varchar', length: 2048, nullable: true }) avatarUrl!: string | null;
  @Column({ name: 'cover_url', type: 'varchar', length: 2048, nullable: true }) coverUrl!: string | null;
  @Column({ name: 'account_type', type: 'varchar', length: 20, default: AccountType.STANDARD }) accountType!: AccountType;
  @Column({ name: 'is_private', type: 'boolean', default: false }) isPrivate!: boolean;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt!: Date;
  @OneToOne(() => User, (user) => user.profile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' }) user!: User;
}
