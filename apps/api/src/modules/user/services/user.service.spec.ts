import { ForbiddenException } from '@nestjs/common';
import { UserStatus, UserType } from '@islam-sevgisi/shared';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { User } from '../entities/user.entity';
import { UserRepository } from '../repositories/user.repository';
import { UserService } from './user.service';

describe('UserService session lifecycle', () => {
  let findByFirebaseUid: jest.MockedFunction<UserRepository['findByFirebaseUid']>;
  let create: jest.MockedFunction<UserRepository['create']>;
  let save: jest.MockedFunction<UserRepository['save']>;
  let service: UserService;

  beforeEach(() => {
    findByFirebaseUid = jest.fn();
    create = jest.fn((input) => Object.assign(makeUser(), input));
    save = jest.fn(async (user) => user);
    service = new UserService(
      { findByFirebaseUid, create, save } as unknown as UserRepository,
    );
  });

  it('creates a GUEST user for the first anonymous identity', async () => {
    findByFirebaseUid.mockResolvedValue(null);

    const user = await service.syncIdentity(identity({ isAnonymous: true }));

    expect(user.userType).toBe(UserType.GUEST);
    expect(user.status).toBe(UserStatus.ACTIVE);
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ userType: UserType.GUEST }));
  });

  it('creates a REGISTERED user for the first registered identity', async () => {
    findByFirebaseUid.mockResolvedValue(null);

    const user = await service.syncIdentity(identity({ isAnonymous: false }));

    expect(user.userType).toBe(UserType.REGISTERED);
  });

  it('does not create a duplicate user on a second session for the same Firebase UID', async () => {
    let stored: User | null = null;
    findByFirebaseUid.mockImplementation(async () => stored);
    save.mockImplementation(async (user) => {
      stored = user;
      return user;
    });

    await service.syncIdentity(identity({ isAnonymous: true }));
    await service.syncIdentity(identity({ isAnonymous: true }));

    expect(create).toHaveBeenCalledTimes(1);
  });

  it('upgrades a GUEST user to REGISTERED', async () => {
    const user = makeUser({ userType: UserType.GUEST });
    findByFirebaseUid.mockResolvedValue(user);

    await service.syncIdentity(identity({ isAnonymous: false }));

    expect(user.userType).toBe(UserType.REGISTERED);
  });

  it('never downgrades a REGISTERED user to GUEST', async () => {
    const user = makeUser({ userType: UserType.REGISTERED });
    findByFirebaseUid.mockResolvedValue(user);

    await service.syncIdentity(identity({ isAnonymous: true }));

    expect(user.userType).toBe(UserType.REGISTERED);
  });

  it('synchronizes email and phone only from the verified identity', async () => {
    const user = makeUser({ email: 'old@example.com', phoneNumber: null });
    findByFirebaseUid.mockResolvedValue(user);

    await service.syncIdentity(
      identity({ email: 'verified@example.com', phoneNumber: '+905551112233' }),
    );

    expect(user.email).toBe('verified@example.com');
    expect(user.phoneNumber).toBe('+905551112233');
    expect(user.lastLoginAt).toBeInstanceOf(Date);
  });

  it('forbids a suspended user without reactivating it', async () => {
    const user = makeUser({ status: UserStatus.SUSPENDED });
    findByFirebaseUid.mockResolvedValue(user);

    await expect(service.syncIdentity(identity())).rejects.toBeInstanceOf(ForbiddenException);
    expect(user.status).toBe(UserStatus.SUSPENDED);
    expect(save).not.toHaveBeenCalled();
  });

  it('forbids a deleted user without creating a replacement', async () => {
    const user = makeUser({ status: UserStatus.DELETED, deletedAt: new Date() });
    findByFirebaseUid.mockResolvedValue(user);

    await expect(service.syncIdentity(identity())).rejects.toBeInstanceOf(ForbiddenException);
    expect(create).not.toHaveBeenCalled();
  });

  it('forbids profile access for an ACTIVE GUEST with a registration-required error', async () => {
    findByFirebaseUid.mockResolvedValue(makeUser({ userType: UserType.GUEST }));

    await expect(
      service.requireActiveRegisteredByFirebaseUid('firebase-uid'),
    ).rejects.toEqual(
      new ForbiddenException('Registration is required to manage a profile'),
    );
  });

  it.each([UserStatus.SUSPENDED, UserStatus.DELETED])(
    'keeps %s users forbidden from registered profile access',
    async (status) => {
      findByFirebaseUid.mockResolvedValue(
        makeUser({ status, deletedAt: status === UserStatus.DELETED ? new Date() : null }),
      );

      await expect(
        service.requireActiveRegisteredByFirebaseUid('firebase-uid'),
      ).rejects.toBeInstanceOf(ForbiddenException);
    },
  );

  it('recovers from a concurrent Firebase UID unique collision without duplicating the user', async () => {
    const concurrentUser = makeUser({ firebaseUid: 'firebase-uid' });
    findByFirebaseUid.mockResolvedValueOnce(null).mockResolvedValueOnce(concurrentUser);
    save
      .mockRejectedValueOnce({ code: '23505', constraint: 'uq_users_firebase_uid' })
      .mockResolvedValueOnce(concurrentUser);

    await expect(service.syncIdentity(identity())).resolves.toBe(concurrentUser);
    expect(create).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledTimes(2);
  });
});

function identity(overrides: Partial<AuthenticatedIdentity> = {}): AuthenticatedIdentity {
  return {
    firebaseUid: 'firebase-uid',
    email: 'user@example.com',
    signInProvider: 'password',
    isAnonymous: false,
    ...overrides,
  };
}

function makeUser(overrides: Partial<User> = {}): User {
  return Object.assign(new User(), {
    id: 'user-id',
    firebaseUid: 'firebase-uid',
    email: null,
    phoneNumber: null,
    userType: UserType.REGISTERED,
    status: UserStatus.ACTIVE,
    lastLoginAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
    ...overrides,
  });
}
