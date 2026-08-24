import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentIdentity } from '../../auth/current-identity.decorator';
import { FirebaseAuthGuard } from '../../auth/firebase-auth.guard';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { CreateDhikrReminderDto, InstallationParamDto, NotificationTypeParamDto, RegisterPushDeviceDto, ReminderIdParamDto, UpdateDhikrReminderDto, UpdateNotificationPreferenceDto } from '../dto/notification.dto';
import { DhikrReminderListDto, DhikrReminderResponseDto, NotificationPreferenceDto, NotificationPreferenceListDto, PushDeviceResponseDto } from '../dto/notification-response.dto';
import { NotificationService } from '../services/notification.service';

@ApiTags('me') @ApiBearerAuth('firebase-auth') @UseGuards(FirebaseAuthGuard) @Controller({ path: 'me', version: '1' })
export class NotificationController {
  constructor(private readonly service: NotificationService) {}
  @Put('push-devices/:installationId') @ApiOperation({ summary: 'Register or rotate a push device token', description: 'Available to active guest and registered users. Push tokens are never returned.' }) @ApiOkResponse({ type: PushDeviceResponseDto })
  register(@CurrentIdentity() identity: AuthenticatedIdentity, @Param() params: InstallationParamDto, @Body() dto: RegisterPushDeviceDto) { return this.service.registerDevice(identity, params.installationId, dto); }
  @Delete('push-devices/:installationId') @HttpCode(HttpStatus.NO_CONTENT) @ApiNoContentResponse()
  async deactivate(@CurrentIdentity() identity: AuthenticatedIdentity, @Param() params: InstallationParamDto) { await this.service.deactivateDevice(identity, params.installationId); }
  @Get('notification-preferences') @ApiOperation({ summary: 'Get effective opt-in notification preferences' }) @ApiOkResponse({ type: NotificationPreferenceListDto })
  preferences(@CurrentIdentity() identity: AuthenticatedIdentity) { return this.service.preferences(identity); }
  @Put('notification-preferences/:type') @ApiOkResponse({ type: NotificationPreferenceDto })
  preference(@CurrentIdentity() identity: AuthenticatedIdentity, @Param() params: NotificationTypeParamDto, @Body() dto: UpdateNotificationPreferenceDto) { return this.service.setPreference(identity, params.type, dto.enabled); }
  @Get('dhikr-reminders') @ApiOkResponse({ type: DhikrReminderListDto }) reminders(@CurrentIdentity() identity: AuthenticatedIdentity) { return this.service.listReminders(identity); }
  @Post('dhikr-reminders') @ApiOperation({ summary: 'Create a private recurring Dhikr reminder definition', description: 'Does not enable notification preference or perform delivery.' }) @ApiCreatedResponse({ type: DhikrReminderResponseDto })
  createReminder(@CurrentIdentity() identity: AuthenticatedIdentity, @Body() dto: CreateDhikrReminderDto) { return this.service.createReminder(identity, dto); }
  @Patch('dhikr-reminders/:reminderId') @ApiOkResponse({ type: DhikrReminderResponseDto })
  updateReminder(@CurrentIdentity() identity: AuthenticatedIdentity, @Param() params: ReminderIdParamDto, @Body() dto: UpdateDhikrReminderDto) { return this.service.updateReminder(identity, params.reminderId, dto); }
  @Delete('dhikr-reminders/:reminderId') @HttpCode(HttpStatus.NO_CONTENT) @ApiNoContentResponse()
  async deleteReminder(@CurrentIdentity() identity: AuthenticatedIdentity, @Param() params: ReminderIdParamDto) { await this.service.deleteReminder(identity, params.reminderId); }
}
