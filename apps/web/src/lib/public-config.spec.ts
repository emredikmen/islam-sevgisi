import { afterEach, describe, expect, it } from 'vitest';
import { getPublicWebConfig, PublicConfigError } from './public-config';

const names = ['NEXT_PUBLIC_API_BASE_URL', 'NEXT_PUBLIC_FIREBASE_API_KEY', 'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN', 'NEXT_PUBLIC_FIREBASE_PROJECT_ID', 'NEXT_PUBLIC_FIREBASE_APP_ID'] as const;
const original = Object.fromEntries(names.map((name) => [name, process.env[name]]));
afterEach(() => { for (const name of names) process.env[name] = original[name]; });

describe('public web config', () => {
  it('returns only public API and Firebase values', () => { setValid(); expect(getPublicWebConfig()).toEqual({ apiBaseUrl: 'http://localhost:3000', firebase: { apiKey: 'public-key', authDomain: 'project.firebaseapp.com', projectId: 'project', appId: 'app-id' } }); });
  it('reports missing variable names without sensitive values', () => { setValid(); delete process.env.NEXT_PUBLIC_FIREBASE_APP_ID; expect(() => getPublicWebConfig()).toThrow(PublicConfigError); try { getPublicWebConfig(); } catch (error) { expect((error as PublicConfigError).missingVariables).toEqual(['NEXT_PUBLIC_FIREBASE_APP_ID']); expect((error as Error).message).not.toContain('public-key'); } });
  it('normalizes a trailing API base slash', () => { setValid(); process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost:3000/'; expect(getPublicWebConfig().apiBaseUrl).toBe('http://localhost:3000'); });
});

function setValid() { process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost:3000'; process.env.NEXT_PUBLIC_FIREBASE_API_KEY = 'public-key'; process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = 'project.firebaseapp.com'; process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = 'project'; process.env.NEXT_PUBLIC_FIREBASE_APP_ID = 'app-id'; }
