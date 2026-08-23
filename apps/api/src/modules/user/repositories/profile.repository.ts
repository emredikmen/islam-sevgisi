import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, Repository } from 'typeorm';
import { Profile } from '../entities/profile.entity';

@Injectable()
export class ProfileRepository {
  constructor(@InjectRepository(Profile) private readonly repository: Repository<Profile>) {}
  findByUserId(userId: string): Promise<Profile | null> { return this.repository.findOneBy({ userId }); }
  create(profile: DeepPartial<Profile>): Profile { return this.repository.create(profile); }
  save(profile: Profile): Promise<Profile> { return this.repository.save(profile); }
}
