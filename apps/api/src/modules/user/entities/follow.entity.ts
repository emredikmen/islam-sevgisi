import { Check, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Column, Unique } from 'typeorm';
import { User } from './user.entity';

@Entity({ name: 'follows' })
@Unique('uq_follows_pair', ['followerUserId', 'followingUserId'])
@Check('ck_follows_not_self', '"follower_user_id" <> "following_user_id"')
@Index('idx_follows_follower', ['followerUserId'])
@Index('idx_follows_following', ['followingUserId'])
export class Follow {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'follower_user_id', type: 'uuid' }) followerUserId!: string;
  @Column({ name: 'following_user_id', type: 'uuid' }) followingUserId!: string;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @ManyToOne(() => User, (user) => user.following, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'follower_user_id' }) followerUser!: User;
  @ManyToOne(() => User, (user) => user.followers, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'following_user_id' }) followingUser!: User;
}
