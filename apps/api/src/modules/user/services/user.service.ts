import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { UserStatus, UserType } from '@islam-sevgisi/shared';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { isUniqueConstraintViolation } from '../database-error.util';
import { UserRepository } from '../repositories/user.repository';
import { User } from '../entities/user.entity';

@Injectable()
export class UserService {
  constructor(private readonly users: UserRepository) {}
  findById(id: string): Promise<User | null> { return this.users.findById(id); }

  async syncIdentity(identity: AuthenticatedIdentity): Promise<User> {
    let user = await this.users.findByFirebaseUid(identity.firebaseUid, true);

    if (!user) {
      user = this.users.create({
        firebaseUid: identity.firebaseUid,
        email: identity.email ?? null,
        phoneNumber: identity.phoneNumber ?? null,
        userType: identity.isAnonymous ? UserType.GUEST : UserType.REGISTERED,
        status: UserStatus.ACTIVE,
        lastLoginAt: new Date(),
      });

      try {
        return await this.users.save(user);
      } catch (error: unknown) {
        if (!isUniqueConstraintViolation(error, ['uq_users_firebase_uid'])) {
          throw error;
        }

        user = await this.users.findByFirebaseUid(identity.firebaseUid, true);
        if (!user) {
          throw error;
        }
      }
    }

    this.assertActive(user);
    user.email = identity.email ?? null;
    user.phoneNumber = identity.phoneNumber ?? null;
    user.lastLoginAt = new Date();
    if (!identity.isAnonymous && user.userType === UserType.GUEST) {
      user.userType = UserType.REGISTERED;
    }

    return this.users.save(user);
  }

  async requireActiveByFirebaseUid(firebaseUid: string): Promise<User> {
    const user = await this.users.findByFirebaseUid(firebaseUid, true);
    if (!user) {
      throw new NotFoundException('Application user not found');
    }
    this.assertActive(user);
    return user;
  }

  async requireActiveRegisteredByFirebaseUid(firebaseUid: string): Promise<User> {
    const user = await this.requireActiveByFirebaseUid(firebaseUid);
    if (user.userType !== UserType.REGISTERED) {
      throw new ForbiddenException('Registration is required to manage a profile');
    }
    return user;
  }

  private assertActive(user: User): void {
    if (user.status !== UserStatus.ACTIVE || user.deletedAt !== null) {
      throw new ForbiddenException('Application account is not active');
    }
  }
}
