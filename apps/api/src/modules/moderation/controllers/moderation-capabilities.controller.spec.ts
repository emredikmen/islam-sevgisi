import { GUARDS_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { FirebaseAuthGuard } from '../../auth/firebase-auth.guard';
import { AuthorizationRole } from '../moderation.types';
import { ModerationCapabilitiesController } from './moderation.controller';

describe('ModerationCapabilitiesController', () => {
  it('uses Firebase Bearer authentication on the current-user route', () => {
    expect(Reflect.getMetadata(PATH_METADATA, ModerationCapabilitiesController)).toBe('me');
    expect(Reflect.getMetadata(GUARDS_METADATA, ModerationCapabilitiesController)).toContain(FirebaseAuthGuard);
  });

  it('returns only server-resolved capability data for the authenticated identity', async () => {
    const response = { roles: [AuthorizationRole.MODERATOR], canAccessModeration: true, canViewAudit: false };
    const authorization = { capabilities: jest.fn().mockResolvedValue(response) };
    const controller = new ModerationCapabilitiesController(authorization as never);
    const identity = { firebaseUid: 'current', signInProvider: 'password', isAnonymous: false };
    await expect(controller.capabilities(identity)).resolves.toEqual(response);
    expect(authorization.capabilities).toHaveBeenCalledWith(identity);
  });
});
