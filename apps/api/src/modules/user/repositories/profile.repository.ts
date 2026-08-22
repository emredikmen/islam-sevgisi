import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Profile } from '../entities/profile.entity';

@Injectable()
export class ProfileRepository {
  constructor(@InjectRepository(Profile) private readonly repository: Repository<Profile>) {}
  findByUserId(userId: string): Promise<Profile | null> { return this.repository.findOneBy({ userId }); }
}
