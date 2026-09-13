import type { Auth, DecodedIdToken } from 'firebase-admin/auth';
import { AuthenticationUnavailableError } from './authentication-unavailable.error';
import { FirebaseIdentityTokenVerifier } from './firebase-identity-token-verifier';

describe('FirebaseIdentityTokenVerifier', () => {
  it('maps a registered Firebase token to an authenticated identity', async () => {
    const { auth, verifyIdToken } = createAuthMock(
      createDecodedToken({
        uid: 'registered-uid',
        email: 'registered@example.com',
        phone_number: '+905555555555',
        signInProvider: 'password',
      }),
    );

    const verifier = new FirebaseIdentityTokenVerifier(auth);

    await expect(verifier.verify('verified-token')).resolves.toEqual({
      firebaseUid: 'registered-uid',
      email: 'registered@example.com',
      phoneNumber: '+905555555555',
      signInProvider: 'password',
      isAnonymous: false,
      authTime: 1,
    });
    expect(verifyIdToken).toHaveBeenCalledWith('verified-token');
  });

  it('detects an anonymous identity from the verified Firebase sign-in provider claim', async () => {
    const { auth } = createAuthMock(
      createDecodedToken({ uid: 'anonymous-uid', signInProvider: 'anonymous' }),
    );

    const verifier = new FirebaseIdentityTokenVerifier(auth);

    await expect(verifier.verify('anonymous-token')).resolves.toEqual({
      firebaseUid: 'anonymous-uid',
      signInProvider: 'anonymous',
      isAnonymous: true,
      authTime: 1,
    });
  });

  it('fails in a controlled way when Firebase authentication is disabled', async () => {
    const verifier = new FirebaseIdentityTokenVerifier(null);

    await expect(verifier.verify('unused-token')).rejects.toBeInstanceOf(
      AuthenticationUnavailableError,
    );
  });
});

function createAuthMock(decodedToken: DecodedIdToken): {
  auth: jest.Mocked<Auth>;
  verifyIdToken: jest.MockedFunction<Auth['verifyIdToken']>;
} {
  const verifyIdToken = jest.fn().mockResolvedValue(decodedToken);
  return {
    auth: { verifyIdToken } as unknown as jest.Mocked<Auth>,
    verifyIdToken,
  };
}

function createDecodedToken({
  uid,
  email,
  phone_number,
  signInProvider,
}: {
  uid: string;
  email?: string;
  phone_number?: string;
  signInProvider: string;
}): DecodedIdToken {
  return {
    aud: 'project-id',
    auth_time: 1,
    exp: 2,
    firebase: { identities: {}, sign_in_provider: signInProvider },
    iat: 1,
    iss: 'https://securetoken.google.com/project-id',
    sub: uid,
    uid,
    ...(email ? { email } : {}),
    ...(phone_number ? { phone_number } : {}),
  };
}
