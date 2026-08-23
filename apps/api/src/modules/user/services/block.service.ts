import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { UserType } from '@islam-sevgisi/shared';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { Profile } from '../entities/profile.entity';
import { UserBlockRepository } from '../repositories/user-block.repository';
import { ProfileRepository } from '../repositories/profile.repository';
import { UserService } from './user.service';

const USERNAME_PATTERN = /^[a-z0-9_]{3,30}$/;

@Injectable()
export class BlockService {
  constructor(
    private readonly blocks: UserBlockRepository,
    private readonly profiles: ProfileRepository,
    private readonly users: UserService,
  ) {}

  hasBlockBetween(firstUserId: string, secondUserId: string): Promise<boolean> {
    return this.blocks.hasBetween(firstUserId, secondUserId);
  }

  async requireNoBlockBetween(firstUserId: string, secondUserId: string): Promise<void> {
    if (await this.hasBlockBetween(firstUserId, secondUserId)) {
      throw new NotFoundException('Public profile not found');
    }
  }

  async block(identity: AuthenticatedIdentity, username: string): Promise<void> {
    const [requester, target] = await Promise.all([
      this.requireBlockWriter(identity), this.requireRegisteredTarget(username),
    ]);
    this.assertNotSelf(requester.id, target.userId);
    await this.blocks.blockAndRemoveFollows(requester.id, target.userId);
  }

  async unblock(identity: AuthenticatedIdentity, username: string): Promise<void> {
    const [requester, target] = await Promise.all([
      this.requireBlockWriter(identity), this.requireRegisteredTarget(username),
    ]);
    this.assertNotSelf(requester.id, target.userId);
    await this.blocks.delete(requester.id, target.userId);
  }

  private async requireBlockWriter(identity: AuthenticatedIdentity) {
    const user = await this.users.requireActiveByFirebaseUid(identity.firebaseUid);
    if (user.userType !== UserType.REGISTERED) {
      throw new ForbiddenException('Registration is required to block users');
    }
    return user;
  }

  private async requireRegisteredTarget(username: string): Promise<Profile> {
    const normalized = username.trim().toLowerCase();
    if (!USERNAME_PATTERN.test(normalized)) throw new BadRequestException('Username is invalid');
    const profile = await this.profiles.findActiveByUsername(normalized);
    if (!profile || profile.user.userType !== UserType.REGISTERED) {
      throw new NotFoundException('Public profile not found');
    }
    return profile;
  }

  private assertNotSelf(requesterId: string, targetId: string): void {
    if (requesterId === targetId) throw new BadRequestException('Users cannot block themselves');
  }
}
