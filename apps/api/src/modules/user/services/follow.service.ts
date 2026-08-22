import { Injectable } from '@nestjs/common';
import { Follow } from '../entities/follow.entity';
import { FollowRepository } from '../repositories/follow.repository';

@Injectable()
export class FollowService {
  constructor(private readonly follows: FollowRepository) {}
  findFollowers(userId: string): Promise<Follow[]> { return this.follows.findFollowers(userId); }
}
