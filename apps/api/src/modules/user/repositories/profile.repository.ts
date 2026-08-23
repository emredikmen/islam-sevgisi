import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, Repository } from 'typeorm';
import { Profile } from '../entities/profile.entity';
import { UserStatus } from '@islam-sevgisi/shared';

@Injectable()
export class ProfileRepository {
  constructor(@InjectRepository(Profile) private readonly repository: Repository<Profile>) {}
  findByUserId(userId: string): Promise<Profile | null> { return this.repository.findOneBy({ userId }); }
  findActiveByUsername(username: string): Promise<Profile | null> {
    return this.repository
      .createQueryBuilder('profile')
      .innerJoinAndSelect('profile.user', 'user')
      .where('LOWER(profile.username) = LOWER(:username)', { username })
      .andWhere('user.status = :status', { status: UserStatus.ACTIVE })
      .andWhere('user.deleted_at IS NULL')
      .getOne();
  }
  create(profile: DeepPartial<Profile>): Profile { return this.repository.create(profile); }
  save(profile: Profile): Promise<Profile> { return this.repository.save(profile); }
}
