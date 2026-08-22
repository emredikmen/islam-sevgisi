import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Follow } from '../entities/follow.entity';

@Injectable()
export class FollowRepository {
  constructor(@InjectRepository(Follow) private readonly repository: Repository<Follow>) {}
  findFollowers(followingUserId: string): Promise<Follow[]> { return this.repository.findBy({ followingUserId }); }
}
