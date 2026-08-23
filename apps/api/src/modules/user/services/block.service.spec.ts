/* eslint-disable @typescript-eslint/unbound-method */
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { AccountType, UserStatus, UserType } from '@islam-sevgisi/shared';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { Profile } from '../entities/profile.entity';
import { User } from '../entities/user.entity';
import { ProfileRepository } from '../repositories/profile.repository';
import { UserBlockRepository } from '../repositories/user-block.repository';
import { UserService } from './user.service';
import { BlockService } from './block.service';

const REQUESTER_ID = '11111111-1111-4111-8111-111111111111';
const TARGET_ID = '22222222-2222-4222-8222-222222222222';

describe('BlockService', () => {
  const identity: AuthenticatedIdentity = { firebaseUid: 'uid', signInProvider: 'password', isAnonymous: false };
  let blocks: jest.Mocked<UserBlockRepository>;
  let profiles: jest.Mocked<ProfileRepository>;
  let users: jest.Mocked<UserService>;
  let service: BlockService;

  beforeEach(() => {
    blocks = { hasBetween: jest.fn(), blockAndRemoveFollows: jest.fn(), delete: jest.fn() } as unknown as jest.Mocked<UserBlockRepository>;
    profiles = { findActiveByUsername: jest.fn() } as unknown as jest.Mocked<ProfileRepository>;
    users = { requireActiveByFirebaseUid: jest.fn() } as unknown as jest.Mocked<UserService>;
    service = new BlockService(blocks, profiles, users);
    users.requireActiveByFirebaseUid.mockResolvedValue(makeUser());
    profiles.findActiveByUsername.mockResolvedValue(makeProfile());
    blocks.hasBetween.mockResolvedValue(false);
  });

  it('allows an ACTIVE REGISTERED requester to block and delegates atomic follow cleanup', async () => {
    await service.block(identity, 'target_user');
    expect(blocks.blockAndRemoveFollows).toHaveBeenCalledWith(REQUESTER_ID, TARGET_ID);
  });

  it('rejects a GUEST block with 403', async () => {
    users.requireActiveByFirebaseUid.mockResolvedValue(makeUser({ userType: UserType.GUEST }));
    await expect(service.block(identity, 'target_user')).rejects.toBeInstanceOf(ForbiddenException);
  });

  it.each([UserStatus.SUSPENDED, UserStatus.DELETED])('preserves %s requester 403', async (status) => {
    users.requireActiveByFirebaseUid.mockRejectedValue(new ForbiddenException(`${status} account`));
    await expect(service.block(identity, 'target_user')).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects self-block with 400', async () => {
    users.requireActiveByFirebaseUid.mockResolvedValue(makeUser({ id: TARGET_ID }));
    await expect(service.block(identity, 'target_user')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('returns 404 for a missing or inactive target', async () => {
    profiles.findActiveByUsername.mockResolvedValue(null);
    await expect(service.block(identity, 'missing_user')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns 404 for a non-registered target', async () => {
    profiles.findActiveByUsername.mockResolvedValue(makeProfile({ user: makeUser({ id: TARGET_ID, userType: UserType.GUEST }) }));
    await expect(service.block(identity, 'target_user')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('keeps duplicate block idempotent through the repository operation', async () => {
    await service.block(identity, 'target_user');
    await service.block(identity, 'target_user');
    expect(blocks.blockAndRemoveFollows).toHaveBeenCalledTimes(2);
  });

  it('removes an existing block on unblock', async () => {
    await service.unblock(identity, 'target_user');
    expect(blocks.delete).toHaveBeenCalledWith(REQUESTER_ID, TARGET_ID);
  });

  it('keeps missing unblock idempotent', async () => {
    await expect(service.unblock(identity, 'target_user')).resolves.toBeUndefined();
  });

  it('rejects self-unblock consistently', async () => {
    users.requireActiveByFirebaseUid.mockResolvedValue(makeUser({ id: TARGET_ID }));
    await expect(service.unblock(identity, 'target_user')).rejects.toBeInstanceOf(BadRequestException);
  });

  it.each([[REQUESTER_ID, TARGET_ID], [TARGET_ID, REQUESTER_ID]])('hides either block direction as 404', async () => {
    blocks.hasBetween.mockResolvedValue(true);
    await expect(service.requireNoBlockBetween(REQUESTER_ID, TARGET_ID)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('allows visibility when no block exists', async () => {
    await expect(service.requireNoBlockBetween(REQUESTER_ID, TARGET_ID)).resolves.toBeUndefined();
  });
});

function makeUser(overrides: Partial<User> = {}): User {
  return Object.assign(new User(), { id: REQUESTER_ID, firebaseUid: 'uid', userType: UserType.REGISTERED,
    status: UserStatus.ACTIVE, deletedAt: null, ...overrides });
}
function makeProfile(overrides: Partial<Profile> = {}): Profile {
  return Object.assign(new Profile(), { userId: TARGET_ID, username: 'target_user', displayName: 'Target',
    bio: null, avatarUrl: null, coverUrl: null, accountType: AccountType.STANDARD, isPrivate: false,
    user: makeUser({ id: TARGET_ID }), ...overrides });
}
