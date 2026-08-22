import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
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

@Module({
  imports: [TypeOrmModule.forFeature([User, Profile, Device, Follow])],
  providers: [UserRepository, ProfileRepository, DeviceRepository, FollowRepository, UserService, ProfileService, DeviceService, FollowService],
  exports: [UserService, ProfileService, DeviceService, FollowService],
})
export class UserModule {}
