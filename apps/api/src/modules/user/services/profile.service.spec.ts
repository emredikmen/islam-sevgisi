import { BadRequestException, ConflictException } from '@nestjs/common';
import { AccountType } from '@islam-sevgisi/shared';
import { Profile } from '../entities/profile.entity';
import { ProfileRepository } from '../repositories/profile.repository';
import { ProfileService } from './profile.service';

describe('ProfileService', () => {
  let findByUserId: jest.MockedFunction<ProfileRepository['findByUserId']>;
  let create: jest.MockedFunction<ProfileRepository['create']>;
  let save: jest.MockedFunction<ProfileRepository['save']>;
  let service: ProfileService;

  beforeEach(() => {
    findByUserId = jest.fn();
    create = jest.fn((input) => Object.assign(new Profile(), input));
    save = jest.fn(async (profile) => profile);
    service = new ProfileService(
      { findByUserId, create, save } as unknown as ProfileRepository,
    );
  });

  it('creates the first profile with server-controlled defaults', async () => {
    findByUserId.mockResolvedValue(null);

    const profile = await service.upsert('user-id', {
      username: 'emre_35',
      displayName: 'Emre',
    });

    expect(profile.userId).toBe('user-id');
    expect(profile.accountType).toBe(AccountType.STANDARD);
    expect(profile.isPrivate).toBe(false);
  });

  it('updates an existing profile without changing admin-controlled fields', async () => {
    const profile = makeProfile({ accountType: AccountType.VERIFIED, isPrivate: true });
    findByUserId.mockResolvedValue(profile);

    const updated = await service.upsert('user-id', {
      username: 'new_name',
      displayName: 'New Name',
      bio: 'Updated bio',
    });

    expect(updated.username).toBe('new_name');
    expect(updated.accountType).toBe(AccountType.VERIFIED);
    expect(updated.isPrivate).toBe(true);
  });

  it('keeps the existing bio when an update omits the optional field', async () => {
    const profile = makeProfile({ bio: 'Existing bio' });
    findByUserId.mockResolvedValue(profile);

    const updated = await service.upsert('user-id', {
      username: 'new_name',
      displayName: 'New Name',
    });

    expect(updated.bio).toBe('Existing bio');
  });

  it('normalizes username to lowercase and trims profile fields', async () => {
    findByUserId.mockResolvedValue(null);

    const profile = await service.upsert('user-id', {
      username: ' Emre_35 ',
      displayName: ' Emre Dikmen ',
      bio: ' Bio ',
    });

    expect(profile.username).toBe('emre_35');
    expect(profile.displayName).toBe('Emre Dikmen');
    expect(profile.bio).toBe('Bio');
  });

  it('rejects a reserved username', async () => {
    await expect(
      service.upsert('user-id', { username: 'Admin', displayName: 'Admin' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(save).not.toHaveBeenCalled();
  });

  it('maps a username unique race to 409 Conflict', async () => {
    findByUserId.mockResolvedValue(null);
    save.mockRejectedValue({ code: '23505', constraint: 'uq_profiles_username_lower' });

    await expect(
      service.upsert('user-id', { username: 'taken_name', displayName: 'Name' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});

function makeProfile(overrides: Partial<Profile> = {}): Profile {
  return Object.assign(new Profile(), {
    id: 'profile-id',
    userId: 'user-id',
    username: 'old_name',
    displayName: 'Old Name',
    bio: null,
    avatarUrl: null,
    coverUrl: null,
    accountType: AccountType.STANDARD,
    isPrivate: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });
}
