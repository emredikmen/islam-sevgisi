import { Inject, Injectable } from '@nestjs/common';
import type { Auth } from 'firebase-admin/auth';
import { FIREBASE_AUTH } from './auth.constants';
import { AuthenticationUnavailableError } from './authentication-unavailable.error';
import { IdentityTokenVerifier } from './identity-token-verifier';
import { AuthenticatedIdentity } from './models/authenticated-identity';

@Injectable()
export class FirebaseIdentityTokenVerifier extends IdentityTokenVerifier {
  constructor(@Inject(FIREBASE_AUTH) private readonly firebaseAuth: Auth | null) {
    super();
  }

  async verify(token: string): Promise<AuthenticatedIdentity> {
    if (!this.firebaseAuth) {
      throw new AuthenticationUnavailableError();
    }

    const decodedToken = await this.firebaseAuth.verifyIdToken(token);
    const signInProvider = decodedToken.firebase.sign_in_provider;

    return {
      firebaseUid: decodedToken.uid,
      ...(decodedToken.email ? { email: decodedToken.email } : {}),
      ...(decodedToken.phone_number ? { phoneNumber: decodedToken.phone_number } : {}),
      signInProvider,
      isAnonymous: signInProvider === 'anonymous',
      authTime: decodedToken.auth_time,
    };
  }
}
