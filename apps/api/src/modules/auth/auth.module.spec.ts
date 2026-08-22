import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { FIREBASE_AUTH } from './auth.constants';
import { AuthModule } from './auth.module';

jest.mock('firebase-admin/app', () => ({
  applicationDefault: jest.fn(),
  getApp: jest.fn(),
  getApps: jest.fn(() => []),
  initializeApp: jest.fn(),
}));
jest.mock('firebase-admin/auth', () => ({ getAuth: jest.fn() }));

describe('AuthModule', () => {
  it('initializes without Firebase credentials when Firebase is disabled', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          ignoreEnvFile: true,
          load: [() => ({ FIREBASE_ENABLED: false })],
        }),
        AuthModule,
      ],
    }).compile();

    expect(moduleRef.get(FIREBASE_AUTH)).toBeNull();
    await moduleRef.close();
  });
});
