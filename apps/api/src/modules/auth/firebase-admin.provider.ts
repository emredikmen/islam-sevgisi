import { Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { applicationDefault, getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import type { Auth } from 'firebase-admin/auth';
import { FIREBASE_AUTH } from './auth.constants';

export const firebaseAuthProvider: Provider = {
  provide: FIREBASE_AUTH,
  inject: [ConfigService],
  useFactory: (config: ConfigService): Auth | null => {
    if (!config.get<boolean>('FIREBASE_ENABLED', false)) {
      return null;
    }

    const projectId = config.get<string>('FIREBASE_PROJECT_ID');
    const app = getApps().length > 0
      ? getApp()
      : initializeApp({
          credential: applicationDefault(),
          ...(projectId ? { projectId } : {}),
        });

    return getAuth(app);
  },
};
