import { Injectable } from '@nestjs/common';
import { UserType } from '@islam-sevgisi/shared';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { MeResponseDto } from '../dto/me-response.dto';
import { ProfileResponseDto } from '../dto/profile-response.dto';
import { SessionResponseDto } from '../dto/session-response.dto';
import { UpdateProfileDto } from '../dto/update-profile.dto';
import { Profile } from '../entities/profile.entity';
import { User } from '../entities/user.entity';
import { ProfileService } from './profile.service';
import { UserService } from './user.service';

@Injectable()
export class AccountService {
  constructor(
    private readonly users: UserService,
    private readonly profiles: ProfileService,
  ) {}

  async syncSession(identity: AuthenticatedIdentity): Promise<SessionResponseDto> {
    return this.toSessionResponse(await this.users.syncIdentity(identity));
  }

  async getMe(identity: AuthenticatedIdentity): Promise<MeResponseDto> {
    const user = await this.users.requireActiveByFirebaseUid(identity.firebaseUid);
    const profile = await this.profiles.findByUserId(user.id);
    return {
      ...this.toSessionResponse(user),
      profile: profile ? this.toProfileResponse(profile) : null,
      onboardingRequired: user.userType === UserType.REGISTERED && profile === null,
    };
  }

  async upsertProfile(
    identity: AuthenticatedIdentity,
    input: UpdateProfileDto,
  ): Promise<ProfileResponseDto> {
    const user = await this.users.requireActiveRegisteredByFirebaseUid(identity.firebaseUid);
    return this.toProfileResponse(await this.profiles.upsert(user.id, input));
  }

  private toSessionResponse(user: User): SessionResponseDto {
    return {
      id: user.id,
      userType: user.userType,
      status: user.status,
      email: user.email,
      phoneNumber: user.phoneNumber,
    };
  }

  private toProfileResponse(profile: Profile): ProfileResponseDto {
    return {
      username: profile.username,
      displayName: profile.displayName,
      bio: profile.bio,
      avatarUrl: profile.avatarUrl,
      coverUrl: profile.coverUrl,
      accountType: profile.accountType,
      isPrivate: profile.isPrivate,
    };
  }
}
