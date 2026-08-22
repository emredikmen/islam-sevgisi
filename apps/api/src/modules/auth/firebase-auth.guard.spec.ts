import { ExecutionContext, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { AuthenticationUnavailableError } from './authentication-unavailable.error';
import { FirebaseAuthGuard } from './firebase-auth.guard';
import { IdentityTokenVerifier } from './identity-token-verifier';
import { AuthenticatedIdentity } from './models/authenticated-identity';
import { AuthenticatedRequest } from './models/authenticated-request';

describe('FirebaseAuthGuard', () => {
  const registeredIdentity: AuthenticatedIdentity = {
    firebaseUid: 'firebase-user-1',
    email: 'user@example.com',
    signInProvider: 'password',
    isAnonymous: false,
  };

  let verifier: jest.Mocked<IdentityTokenVerifier>;
  let verify: jest.MockedFunction<IdentityTokenVerifier['verify']>;
  let guard: FirebaseAuthGuard;

  beforeEach(() => {
    verify = jest.fn();
    verifier = { verify };
    guard = new FirebaseAuthGuard(verifier);
  });

  it('rejects a request without an Authorization header', async () => {
    await expect(guard.canActivate(createContext({ headers: {} }))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(verify).not.toHaveBeenCalled();
  });

  it('rejects a non-Bearer Authorization header', async () => {
    const request = { headers: { authorization: 'Basic credentials' } };

    await expect(guard.canActivate(createContext(request))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(verify).not.toHaveBeenCalled();
  });

  it('rejects an empty Bearer token', async () => {
    const request = { headers: { authorization: 'Bearer ' } };

    await expect(guard.canActivate(createContext(request))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(verify).not.toHaveBeenCalled();
  });

  it('rejects an invalid token without exposing the verifier error', async () => {
    const request = { headers: { authorization: 'Bearer invalid-token' } };
    verify.mockRejectedValue(new Error('sensitive Firebase failure'));

    await expect(guard.canActivate(createContext(request))).rejects.toEqual(
      new UnauthorizedException(),
    );
  });

  it('rejects an expired token', async () => {
    const request = { headers: { authorization: 'Bearer expired-token' } };
    verify.mockRejectedValue(new Error('auth/id-token-expired'));

    await expect(guard.canActivate(createContext(request))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('accepts a valid token and attaches the verified identity to the request', async () => {
    const request: AuthenticatedRequest = {
      headers: { authorization: 'Bearer valid-token' },
    };
    verify.mockResolvedValue(registeredIdentity);

    await expect(guard.canActivate(createContext(request))).resolves.toBe(true);
    expect(verify).toHaveBeenCalledWith('valid-token');
    expect(request.identity).toEqual(registeredIdentity);
  });

  it('reports authentication as unavailable when Firebase is disabled', async () => {
    const request = { headers: { authorization: 'Bearer unused-token' } };
    verify.mockRejectedValue(new AuthenticationUnavailableError());

    await expect(guard.canActivate(createContext(request))).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});

function createContext(request: AuthenticatedRequest): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as ExecutionContext;
}
