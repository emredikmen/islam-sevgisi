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
import { DeviceRepository } from './repositories/device.repository';
import { FollowRepository } from './repositories/follow.repository';
import { ProfileRepository } from './repositories/profile.repository';
import { UserRepository } from './repositories/user.repository';
import { DeviceService } from './services/device.service';
import { FollowService } from './services/follow.service';
import { ProfileService } from './services/profile.service';
import { UserService } from './services/user.service';
import { AccountService } from './services/account.service';

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([User, Profile, Device, Follow])],
  controllers: [SessionController, MeController, UsersController],
  providers: [UserRepository, ProfileRepository, DeviceRepository, FollowRepository, UserService, ProfileService, DeviceService, FollowService, AccountService],
  exports: [UserService, ProfileService, DeviceService, FollowService],
})
export class UserModule {}
