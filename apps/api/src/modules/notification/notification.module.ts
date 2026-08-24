import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { DhikrModule } from '../dhikr/dhikr.module';
import { UserModule } from '../user/user.module';
import { Device } from '../user/entities/device.entity';
import { NotificationController } from './controllers/notification.controller';
import { DhikrReminder, NotificationPreference } from './entities/notification.entities';
import { DisabledNotificationSender, NOTIFICATION_SENDER } from './notification-provider.port';
import { NotificationRepository } from './repositories/notification.repository';
import { NotificationService } from './services/notification.service';
@Module({ imports: [AuthModule, UserModule, DhikrModule, TypeOrmModule.forFeature([Device, NotificationPreference, DhikrReminder])], controllers: [NotificationController], providers: [NotificationRepository, NotificationService, { provide: NOTIFICATION_SENDER, useClass: DisabledNotificationSender }] })
export class NotificationModule {}
