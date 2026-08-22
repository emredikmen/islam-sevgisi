import { Injectable } from '@nestjs/common';
import { Profile } from '../entities/profile.entity';
import { ProfileRepository } from '../repositories/profile.repository';

@Injectable()
export class ProfileService {
  constructor(private readonly profiles: ProfileRepository) {}
  findByUserId(userId: string): Promise<Profile | null> { return this.profiles.findByUserId(userId); }
}
