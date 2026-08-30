import { GUARDS_METADATA } from '@nestjs/common/constants';
import { FirebaseAuthGuard } from '../../auth/firebase-auth.guard';
import { MeController } from './me.controller';

describe('MeController security', () => {
  it('protects blocked-users with the controller Firebase guard', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, MeController)).toContain(FirebaseAuthGuard);
  });
});
