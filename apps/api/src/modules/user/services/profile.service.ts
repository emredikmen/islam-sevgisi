import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { AccountType } from '@islam-sevgisi/shared';
import { isUniqueConstraintViolation } from '../database-error.util';
import { UpdateProfileDto } from '../dto/update-profile.dto';
import { Profile } from '../entities/profile.entity';
import { ProfileRepository } from '../repositories/profile.repository';

const RESERVED_USERNAMES = new Set([
  'admin',
  'administrator',
  'root',
  'system',
  'support',
  'help',
  'api',
  'www',
  'islamsevgisi',
  'islam_sevgisi',
  'official',
  'moderator',
]);

const USERNAME_CONSTRAINTS = ['uq_profiles_username', 'uq_profiles_username_lower'] as const;

@Injectable()
export class ProfileService {
  constructor(private readonly profiles: ProfileRepository) {}
  findByUserId(userId: string): Promise<Profile | null> { return this.profiles.findByUserId(userId); }
  findActiveByUsername(username: string): Promise<Profile | null> { return this.profiles.findActiveByUsername(username); }

  async upsert(userId: string, input: UpdateProfileDto): Promise<Profile> {
    const username = input.username.trim().toLowerCase();
    if (RESERVED_USERNAMES.has(username)) {
      throw new BadRequestException('Username is reserved');
    }

    let profile = await this.profiles.findByUserId(userId);
    if (!profile) {
      profile = this.profiles.create({
        userId,
        username,
        displayName: input.displayName.trim(),
        bio: this.normalizeBio(input.bio),
        avatarUrl: null,
        coverUrl: null,
        accountType: AccountType.STANDARD,
        isPrivate: false,
      });
    } else {
      profile.username = username;
      profile.displayName = input.displayName.trim();
      if (input.bio !== undefined) {
        profile.bio = this.normalizeBio(input.bio);
      }
    }

    try {
      return await this.profiles.save(profile);
    } catch (error: unknown) {
      if (isUniqueConstraintViolation(error, USERNAME_CONSTRAINTS)) {
        throw new ConflictException('Username is already in use');
      }
      throw error;
    }
  }

  private normalizeBio(bio: string | null | undefined): string | null {
    const normalized = bio?.trim();
    return normalized ? normalized : null;
  }
}
