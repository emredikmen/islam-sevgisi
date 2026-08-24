import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Device } from '../../user/entities/device.entity';
import { NotificationPreference, DhikrReminder } from '../entities/notification.entities';
import { NotificationType } from '../notification.types';

@Injectable()
export class NotificationRepository {
  constructor(@InjectRepository(Device) private readonly devices: Repository<Device>, @InjectRepository(NotificationPreference) private readonly preferences: Repository<NotificationPreference>, @InjectRepository(DhikrReminder) private readonly reminders: Repository<DhikrReminder>, private readonly dataSource: DataSource) {}
  async registerDevice(userId: string, installationId: string, platform: string, provider: string, pushToken: string): Promise<Device> {
    return this.dataSource.transaction(async (manager) => {
      await manager.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [pushToken]);
      await manager.query("UPDATE devices SET status='INACTIVE',updated_at=CURRENT_TIMESTAMP WHERE push_token=$1 AND status='ACTIVE' AND NOT (user_id=$2 AND device_uuid=$3)", [pushToken, userId, installationId]);
      await manager.query(`INSERT INTO devices(user_id,device_uuid,platform,push_token,provider,status,last_seen_at) VALUES($1,$2,$3,$4,$5,'ACTIVE',CURRENT_TIMESTAMP) ON CONFLICT(user_id,device_uuid) DO UPDATE SET platform=EXCLUDED.platform,push_token=EXCLUDED.push_token,provider=EXCLUDED.provider,status='ACTIVE',last_seen_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP`, [userId, installationId, platform, pushToken, provider]);
      return (await manager.getRepository(Device).findOneBy({ userId, deviceUuid: installationId }))!;
    });
  }
  async deactivateDevice(userId: string, installationId: string): Promise<'deactivated' | 'missing' | 'foreign'> {
    const owned = await this.devices.findOneBy({ userId, deviceUuid: installationId }); if (owned) { await this.devices.update({ id: owned.id }, { status: 'INACTIVE', lastSeenAt: new Date() }); return 'deactivated'; }
    return await this.devices.exist({ where: { deviceUuid: installationId } }) ? 'foreign' : 'missing';
  }
  listPreferences(userId: string) { return this.preferences.findBy({ userId }); }
  async setPreference(userId: string, notificationType: NotificationType, isEnabled: boolean) { await this.preferences.upsert({ userId, notificationType, isEnabled }, ['userId', 'notificationType']); }
  createReminder(input: Partial<DhikrReminder>) { return this.reminders.create(input); }
  saveReminder(reminder: DhikrReminder) { return this.reminders.save(reminder); }
  listReminders(userId: string) { return this.reminders.find({ where: { userId }, relations: { dhikr: true }, order: { localTime: 'ASC', id: 'ASC' } }); }
  findReminder(id: string) { return this.reminders.findOne({ where: { id }, relations: { dhikr: true } }); }
  async deleteReminder(id: string) { await this.reminders.delete({ id }); }
}
