import { ExecutionContext } from '@nestjs/common';
import { currentIdentityFactory } from './current-identity.decorator';
import { AuthenticatedIdentity } from './models/authenticated-identity';
import { AuthenticatedRequest } from './models/authenticated-request';

describe('CurrentIdentity', () => {
  it('returns the verified identity attached to the HTTP request', () => {
    const identity: AuthenticatedIdentity = {
      firebaseUid: 'firebase-user-1',
      signInProvider: 'google.com',
      isAnonymous: false,
    };
    const request: AuthenticatedRequest = { headers: {}, identity };
    const context = {
      switchToHttp: () => ({ getRequest: () => request }),
    } as ExecutionContext;

    expect(currentIdentityFactory(undefined, context)).toBe(identity);
  });
});
