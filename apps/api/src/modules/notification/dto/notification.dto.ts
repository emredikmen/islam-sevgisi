import { ArrayMinSize, ArrayUnique, IsArray, IsBoolean, IsEnum, IsOptional, IsString, IsUUID, Matches, MaxLength, MinLength } from 'class-validator';
import { DevicePlatform } from '@islam-sevgisi/shared';
import { NotificationType, PushProvider, ReminderDay } from '../notification.types';

export class InstallationParamDto { @IsUUID('4') installationId!: string; }
export class RegisterPushDeviceDto {
  @IsEnum(DevicePlatform) platform!: DevicePlatform;
  @IsEnum(PushProvider) provider!: PushProvider;
  @IsString() @MinLength(1) @MaxLength(512) pushToken!: string;
}
export class NotificationTypeParamDto { @IsEnum(NotificationType) type!: NotificationType; }
export class UpdateNotificationPreferenceDto { @IsBoolean() enabled!: boolean; }
export class ReminderIdParamDto { @IsUUID('4') reminderId!: string; }
export class CreateDhikrReminderDto {
  @IsUUID('4') dhikrId!: string;
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/u) time!: string;
  @IsString() @MinLength(1) @MaxLength(100) timezone!: string;
  @IsArray() @ArrayMinSize(1) @ArrayUnique() @IsEnum(ReminderDay, { each: true }) daysOfWeek!: ReminderDay[];
  @IsOptional() @IsBoolean() enabled = true;
}
export class UpdateDhikrReminderDto {
  @IsOptional() @Matches(/^([01]\d|2[0-3]):[0-5]\d$/u) time?: string;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(100) timezone?: string;
  @IsOptional() @IsArray() @ArrayMinSize(1) @ArrayUnique() @IsEnum(ReminderDay, { each: true }) daysOfWeek?: ReminderDay[];
  @IsOptional() @IsBoolean() enabled?: boolean;
}
