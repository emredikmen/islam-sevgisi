import { ForbiddenException } from '@nestjs/common';
import { AccountType } from '@islam-sevgisi/shared';
import { AuthorizationRole } from '../moderation.types';
import { ModerationAuthorizationService } from './moderation-authorization.service';

const identity = { firebaseUid: 'verified-current-user', signInProvider: 'password', isAnonymous: false };

describe('ModerationAuthorizationService', () => {
  const setup = (roles: AuthorizationRole[] = []) => {
    const users = { requireActiveRegisteredByFirebaseUid: jest.fn().mockResolvedValue({ id: 'current-user' }) };
    const repository = { roles: jest.fn().mockResolvedValue(roles) };
    return { service: new ModerationAuthorizationService(users as never, repository as never), users, repository };
  };

  it('returns no capabilities for an active registered user without a role', async () => {
    await expect(setup().service.capabilities(identity)).resolves.toEqual({
      roles: [],
      canAccessModeration: false,
      canViewAudit: false,
    });
  });

  it('derives moderator capabilities from the current user DB roles', async () => {
    const { service, repository } = setup([AuthorizationRole.MODERATOR]);
    await expect(service.capabilities(identity)).resolves.toEqual({
      roles: [AuthorizationRole.MODERATOR],
      canAccessModeration: true,
      canViewAudit: false,
    });
    expect(repository.roles).toHaveBeenCalledWith('current-user');
  });

  it('derives admin and multiple-role capabilities using existing guard semantics', async () => {
    await expect(setup([AuthorizationRole.ADMIN]).service.capabilities(identity)).resolves.toEqual({
      roles: [AuthorizationRole.ADMIN],
      canAccessModeration: true,
      canViewAudit: true,
    });
    await expect(setup([AuthorizationRole.ADMIN, AuthorizationRole.MODERATOR, AuthorizationRole.ADMIN]).service.capabilities(identity)).resolves.toEqual({
      roles: [AuthorizationRole.MODERATOR, AuthorizationRole.ADMIN],
      canAccessModeration: true,
      canViewAudit: true,
    });
  });

  it.each(Object.values(AccountType))('does not derive capability from public account type %s', async (accountType) => {
    const { service, users } = setup();
    users.requireActiveRegisteredByFirebaseUid.mockResolvedValue({ id: 'current-user', profile: { accountType } });
    await expect(service.capabilities(identity)).resolves.toMatchObject({ canAccessModeration: false, canViewAudit: false });
  });

  it('does not derive capability from Firebase identity fields', async () => {
    await expect(setup().service.capabilities({ ...identity, email: 'admin@example.invalid' })).resolves.toMatchObject({
      roles: [],
      canAccessModeration: false,
    });
  });

  it('preserves guest, suspended and deleted rejection from the registered-user resolver', async () => {
    const { service, users, repository } = setup();
    users.requireActiveRegisteredByFirebaseUid.mockRejectedValue(new ForbiddenException('inactive or guest'));
    await expect(service.capabilities(identity)).rejects.toBeInstanceOf(ForbiddenException);
    expect(repository.roles).not.toHaveBeenCalled();
  });

  it('returns only capability fields and never role-row metadata', async () => {
    const result = await setup([AuthorizationRole.MODERATOR]).service.capabilities(identity);
    expect(result).toEqual({ roles: [AuthorizationRole.MODERATOR], canAccessModeration: true, canViewAudit: false });
    expect(result).not.toHaveProperty('id');
    expect(result).not.toHaveProperty('firebaseUid');
    expect(result).not.toHaveProperty('createdAt');
  });
});
