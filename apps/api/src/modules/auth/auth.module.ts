import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { FirebaseAuthGuard } from './firebase-auth.guard';
import { firebaseAuthProvider } from './firebase-admin.provider';
import { FirebaseIdentityTokenVerifier } from './firebase-identity-token-verifier';
import { IdentityTokenVerifier } from './identity-token-verifier';
import { FIREBASE_AUTH } from './auth.constants';

@Module({
  imports: [ConfigModule],
  providers: [
    firebaseAuthProvider,
    FirebaseIdentityTokenVerifier,
    {
      provide: IdentityTokenVerifier,
      useExisting: FirebaseIdentityTokenVerifier,
    },
    FirebaseAuthGuard,
  ],
  exports: [IdentityTokenVerifier, FirebaseAuthGuard, FIREBASE_AUTH],
})
export class AuthModule {}
