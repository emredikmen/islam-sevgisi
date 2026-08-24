import { ApiProperty } from '@nestjs/swagger';
import { DevicePlatform } from '@islam-sevgisi/shared';
import { NotificationType, PushProvider, PushRegistrationStatus, ReminderDay } from '../notification.types';
export class PushDeviceResponseDto { @ApiProperty() installationId!: string; @ApiProperty({ enum: DevicePlatform }) platform!: DevicePlatform; @ApiProperty({ enum: PushProvider }) provider!: PushProvider; @ApiProperty({ enum: PushRegistrationStatus }) status!: PushRegistrationStatus; }
export class NotificationPreferenceDto { @ApiProperty({ enum: NotificationType }) type!: NotificationType; @ApiProperty() enabled!: boolean; }
export class NotificationPreferenceListDto { @ApiProperty({ type: [NotificationPreferenceDto] }) items!: NotificationPreferenceDto[]; }
export class DhikrReminderTargetDto { @ApiProperty() id!: string; @ApiProperty({ nullable: true }) code!: string | null; @ApiProperty() kind!: string; @ApiProperty() title!: string; }
export class DhikrReminderResponseDto { @ApiProperty() id!: string; @ApiProperty({ type: DhikrReminderTargetDto }) dhikr!: DhikrReminderTargetDto; @ApiProperty() time!: string; @ApiProperty() timezone!: string; @ApiProperty({ enum: ReminderDay, isArray: true }) daysOfWeek!: ReminderDay[]; @ApiProperty() enabled!: boolean; }
export class DhikrReminderListDto { @ApiProperty({ type: [DhikrReminderResponseDto] }) items!: DhikrReminderResponseDto[]; }
