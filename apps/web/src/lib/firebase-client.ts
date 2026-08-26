import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { browserLocalPersistence, getAuth, setPersistence, type Auth } from 'firebase/auth';
import { getPublicWebConfig } from './public-config';

export interface FirebaseClient {
  app: FirebaseApp;
  auth: Auth;
}

let client: FirebaseClient | undefined;

export async function getFirebaseClient(): Promise<FirebaseClient> {
  if (typeof window === 'undefined') throw new Error('Firebase Auth is available only in the browser');
  if (client) return client;
  const config = getPublicWebConfig().firebase;
  const app = getApps().length > 0 ? getApp() : initializeApp(config);
  const auth = getAuth(app);
  await setPersistence(auth, browserLocalPersistence);
  client = { app, auth };
  return client;
}
