import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { AccountType, UserStatus, UserType } from '@islam-sevgisi/shared';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { Profile } from '../entities/profile.entity';
import { User } from '../entities/user.entity';
import { ProfileService } from './profile.service';
import { UserService } from './user.service';
import { AccountService } from './account.service';

describe('AccountService', () => {
  const identity: AuthenticatedIdentity = {
    firebaseUid: 'firebase-uid',
    signInProvider: 'password',
    isAnonymous: false,
  };
  let requireActiveByFirebaseUid: jest.MockedFunction<UserService['requireActiveByFirebaseUid']>;
  let requireActiveRegisteredByFirebaseUid: jest.MockedFunction<UserService['requireActiveRegisteredByFirebaseUid']>;
  let findByUserId: jest.MockedFunction<ProfileService['findByUserId']>;
  let upsert: jest.MockedFunction<ProfileService['upsert']>;
  let service: AccountService;

  beforeEach(() => {
    requireActiveByFirebaseUid = jest.fn();
    requireActiveRegisteredByFirebaseUid = jest.fn();
    findByUserId = jest.fn();
    upsert = jest.fn();
    service = new AccountService(
      { requireActiveByFirebaseUid, requireActiveRegisteredByFirebaseUid } as unknown as UserService,
      { findByUserId, upsert } as unknown as ProfileService,
    );
  });

  it('returns the existing ACTIVE application user', async () => {
    requireActiveByFirebaseUid.mockResolvedValue(makeUser());
    findByUserId.mockResolvedValue(null);

    await expect(service.getMe(identity)).resolves.toEqual(
      expect.objectContaining({ id: 'user-id', status: UserStatus.ACTIVE }),
    );
  });

  it('returns 404 when the application session has not been created', async () => {
    requireActiveByFirebaseUid.mockRejectedValue(
      new NotFoundException('Application user not found'),
    );

    await expect(service.getMe(identity)).rejects.toBeInstanceOf(NotFoundException);
    expect(findByUserId).not.toHaveBeenCalled();
  });

  it('returns onboardingRequired=false for a GUEST without a profile', async () => {
    requireActiveByFirebaseUid.mockResolvedValue(makeUser({ userType: UserType.GUEST }));
    findByUserId.mockResolvedValue(null);

    const response = await service.getMe(identity);

    expect(response.profile).toBeNull();
    expect(response.onboardingRequired).toBe(false);
  });

  it('returns onboardingRequired=true for a REGISTERED user without a profile', async () => {
    requireActiveByFirebaseUid.mockResolvedValue(makeUser({ userType: UserType.REGISTERED }));
    findByUserId.mockResolvedValue(null);

    const response = await service.getMe(identity);

    expect(response.profile).toBeNull();
    expect(response.onboardingRequired).toBe(true);
  });

  it('returns the profile and onboardingRequired=false after onboarding', async () => {
    requireActiveByFirebaseUid.mockResolvedValue(makeUser());
    findByUserId.mockResolvedValue(makeProfile());

    const response = await service.getMe(identity);

    expect(response.profile).toEqual(expect.objectContaining({ username: 'emre_35' }));
    expect(response.onboardingRequired).toBe(false);
  });

  it('does not expose firebaseUid or internal deletion fields', async () => {
    requireActiveByFirebaseUid.mockResolvedValue(makeUser());
    findByUserId.mockResolvedValue(null);

    const response = await service.getMe(identity);

    expect(response).not.toHaveProperty('firebaseUid');
    expect(response).not.toHaveProperty('deletedAt');
  });

  it('derives profile ownership from authenticated identity instead of client input', async () => {
    requireActiveRegisteredByFirebaseUid.mockResolvedValue(
      makeUser({ id: 'authenticated-user-id', userType: UserType.REGISTERED }),
    );
    upsert.mockResolvedValue(makeProfile({ userId: 'authenticated-user-id' }));

    await service.upsertProfile(identity, {
      username: 'emre_35',
      displayName: 'Emre',
    });

    expect(requireActiveRegisteredByFirebaseUid).toHaveBeenCalledWith('firebase-uid');
    expect(upsert).toHaveBeenCalledWith(
      'authenticated-user-id',
      expect.objectContaining({ username: 'emre_35' }),
    );
  });

  it('returns 403 when a GUEST attempts to manage a profile', async () => {
    requireActiveRegisteredByFirebaseUid.mockRejectedValue(
      new ForbiddenException('Registration is required to manage a profile'),
    );

    await expect(
      service.upsertProfile(identity, { username: 'guest_name', displayName: 'Guest' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(upsert).not.toHaveBeenCalled();
  });
});

function makeUser(overrides: Partial<User> = {}): User {
  return Object.assign(new User(), {
    id: 'user-id',
    firebaseUid: 'internal-firebase-uid',
    email: 'user@example.com',
    phoneNumber: null,
    userType: UserType.REGISTERED,
    status: UserStatus.ACTIVE,
    lastLoginAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
    ...overrides,
  });
}

function makeProfile(overrides: Partial<Profile> = {}): Profile {
  return Object.assign(new Profile(), {
    id: 'profile-id',
    userId: 'user-id',
    username: 'emre_35',
    displayName: 'Emre',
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
