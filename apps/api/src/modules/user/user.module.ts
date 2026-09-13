import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { MeController } from './controllers/me.controller';
import { SessionController } from './controllers/session.controller';
import { UsersController } from './controllers/users.controller';
import { Device } from './entities/device.entity';
import { Follow } from './entities/follow.entity';
import { Profile } from './entities/profile.entity';
import { User } from './entities/user.entity';
import { UserBlock } from './entities/user-block.entity';
import { Report } from './entities/report.entity';
import { DeviceRepository } from './repositories/device.repository';
import { FollowRepository } from './repositories/follow.repository';
import { ProfileRepository } from './repositories/profile.repository';
import { UserRepository } from './repositories/user.repository';
import { UserBlockRepository } from './repositories/user-block.repository';
import { ReportRepository } from './repositories/report.repository';
import { DeviceService } from './services/device.service';
import { FollowService } from './services/follow.service';
import { ProfileService } from './services/profile.service';
import { UserService } from './services/user.service';
import { AccountService } from './services/account.service';
import { BlockService } from './services/block.service';
import { ReportService } from './services/report.service';
import { AccountDeletionService } from './services/account-deletion.service';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [AuthModule, StorageModule, TypeOrmModule.forFeature([User, Profile, Device, Follow, UserBlock, Report])],
  controllers: [SessionController, MeController, UsersController],
  providers: [UserRepository, ProfileRepository, DeviceRepository, FollowRepository, UserBlockRepository, ReportRepository, UserService, ProfileService, DeviceService, BlockService, FollowService, ReportService, AccountService, AccountDeletionService],
  exports: [UserService, ProfileService, DeviceService, FollowService, BlockService, ReportService],
})
export class UserModule {}
