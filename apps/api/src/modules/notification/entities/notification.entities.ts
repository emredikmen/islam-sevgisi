import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Dhikr } from '../../dhikr/entities/dhikr.entities';
import { User } from '../../user/entities/user.entity';
import { NotificationType } from '../notification.types';

@Entity('notification_preferences') @Index(['userId', 'notificationType'], { unique: true })
export class NotificationPreference {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'user_id', type: 'uuid' }) userId!: string;
  @ManyToOne(() => User) @JoinColumn({ name: 'user_id' }) user!: User;
  @Column({ name: 'notification_type', type: 'varchar' }) notificationType!: NotificationType;
  @Column({ name: 'is_enabled', default: false }) isEnabled!: boolean;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt!: Date;
}

@Entity('dhikr_reminders') @Index(['userId', 'localTime', 'id'])
export class DhikrReminder {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'user_id', type: 'uuid' }) userId!: string;
  @ManyToOne(() => User) @JoinColumn({ name: 'user_id' }) user!: User;
  @Column({ name: 'dhikr_id', type: 'uuid' }) dhikrId!: string;
  @ManyToOne(() => Dhikr) @JoinColumn({ name: 'dhikr_id' }) dhikr!: Dhikr;
  @Column({ name: 'local_time', type: 'time' }) localTime!: string;
  @Column() timezone!: string;
  @Column({ name: 'days_of_week_mask', type: 'smallint' }) daysOfWeekMask!: number;
  @Column({ name: 'is_enabled', default: true }) isEnabled!: boolean;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt!: Date;
}
