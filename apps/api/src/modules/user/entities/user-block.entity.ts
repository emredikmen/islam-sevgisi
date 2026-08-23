import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { User } from './user.entity';

@Entity({ name: 'user_blocks' })
@Unique('uq_user_blocks_pair', ['blockerUserId', 'blockedUserId'])
@Check('ck_user_blocks_not_self', '"blocker_user_id" <> "blocked_user_id"')
@Index('idx_user_blocks_blocker', ['blockerUserId'])
@Index('idx_user_blocks_blocked', ['blockedUserId'])
export class UserBlock {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'blocker_user_id', type: 'uuid' }) blockerUserId!: string;
  @Column({ name: 'blocked_user_id', type: 'uuid' }) blockedUserId!: string;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'blocker_user_id' }) blockerUser!: User;
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'blocked_user_id' }) blockedUser!: User;
}
