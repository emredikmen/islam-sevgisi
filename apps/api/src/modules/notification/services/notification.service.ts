import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { DhikrService } from '../../dhikr/services/dhikr.service';
import { UserService } from '../../user/services/user.service';
import { CreateDhikrReminderDto, RegisterPushDeviceDto, UpdateDhikrReminderDto } from '../dto/notification.dto';
import { DhikrReminder } from '../entities/notification.entities';
import { NotificationRepository } from '../repositories/notification.repository';
import { NotificationType, PushRegistrationStatus, REMINDER_DAYS, ReminderDay } from '../notification.types';

@Injectable()
export class NotificationService {
  constructor(private readonly repository: NotificationRepository, private readonly users: UserService, private readonly dhikrs: DhikrService) {}
  async registerDevice(identity: AuthenticatedIdentity, installationId: string, dto: RegisterPushDeviceDto) {
    const user = await this.activeUser(identity); const device = await this.repository.registerDevice(user.id, installationId, dto.platform, dto.provider, dto.pushToken);
    return { installationId: device.deviceUuid, platform: device.platform, provider: device.provider, status: PushRegistrationStatus.ACTIVE };
  }
  async deactivateDevice(identity: AuthenticatedIdentity, installationId: string) { const user = await this.activeUser(identity); const result = await this.repository.deactivateDevice(user.id, installationId); if (result === 'foreign') throw new NotFoundException('Push device not found'); }
  async preferences(identity: AuthenticatedIdentity) { const user = await this.activeUser(identity); const rows = new Map((await this.repository.listPreferences(user.id)).map((row) => [row.notificationType, row.isEnabled])); return { items: Object.values(NotificationType).map((type) => ({ type, enabled: rows.get(type) ?? false })) }; }
  async setPreference(identity: AuthenticatedIdentity, type: NotificationType, enabled: boolean) { const user = await this.activeUser(identity); await this.repository.setPreference(user.id, type, enabled); return { type, enabled }; }
  async createReminder(identity: AuthenticatedIdentity, dto: CreateDhikrReminderDto) {
    const user = await this.activeUser(identity); const dhikr = await this.dhikrs.requireAccessibleForUser(user.id, dto.dhikrId); this.validateTimezone(dto.timezone);
    const reminder = this.repository.createReminder({ userId: user.id, dhikrId: dto.dhikrId, localTime: dto.time, timezone: dto.timezone, daysOfWeekMask: this.daysToMask(dto.daysOfWeek), isEnabled: dto.enabled });
    const saved = await this.repository.saveReminder(reminder); saved.dhikr = dhikr; return this.mapReminder(saved);
  }
  async listReminders(identity: AuthenticatedIdentity) { const user = await this.activeUser(identity); return { items: (await this.repository.listReminders(user.id)).map((reminder) => this.mapReminder(reminder)) }; }
  async updateReminder(identity: AuthenticatedIdentity, id: string, dto: UpdateDhikrReminderDto) {
    const user = await this.activeUser(identity); const reminder = await this.requireOwnedReminder(id, user.id); if (Object.keys(dto).length === 0) throw new BadRequestException('At least one reminder field is required');
    if (dto.time !== undefined) reminder.localTime = dto.time; if (dto.timezone !== undefined) { this.validateTimezone(dto.timezone); reminder.timezone = dto.timezone; } if (dto.daysOfWeek !== undefined) reminder.daysOfWeekMask = this.daysToMask(dto.daysOfWeek); if (dto.enabled !== undefined) reminder.isEnabled = dto.enabled;
    return this.mapReminder(await this.repository.saveReminder(reminder));
  }
  async deleteReminder(identity: AuthenticatedIdentity, id: string) { const user = await this.activeUser(identity); const reminder = await this.repository.findReminder(id); if (!reminder) return; if (reminder.userId !== user.id) throw new NotFoundException('Dhikr reminder not found'); await this.repository.deleteReminder(id); }
  private activeUser(identity: AuthenticatedIdentity) { return this.users.requireActiveByFirebaseUid(identity.firebaseUid); }
  private async requireOwnedReminder(id: string, userId: string) { const reminder = await this.repository.findReminder(id); if (!reminder || reminder.userId !== userId) throw new NotFoundException('Dhikr reminder not found'); return reminder; }
  private validateTimezone(value: string) { try { new Intl.DateTimeFormat('en-US', { timeZone: value }).format(); } catch { throw new BadRequestException('Timezone must be a valid IANA timezone'); } }
  private daysToMask(days: ReminderDay[]) { return days.reduce((mask, day) => mask | (1 << REMINDER_DAYS.indexOf(day)), 0); }
  private maskToDays(mask: number) { return REMINDER_DAYS.filter((_day, index) => (mask & (1 << index)) !== 0); }
  private mapReminder(reminder: DhikrReminder) { return { id: reminder.id, dhikr: { id: reminder.dhikr.id, code: reminder.dhikr.code, kind: reminder.dhikr.kind, title: reminder.dhikr.title }, time: reminder.localTime.slice(0, 5), timezone: reminder.timezone, daysOfWeek: this.maskToDays(reminder.daysOfWeekMask), enabled: reminder.isEnabled }; }
}
