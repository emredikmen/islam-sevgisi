import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { User } from 'firebase/auth';
import { firebaseAuthAdapter } from './firebase-auth-adapter';

const mocks = vi.hoisted(() => ({
  auth: {}, signInAnonymously: vi.fn(), createUser: vi.fn(), signInEmail: vi.fn(), linkCredential: vi.fn(), signInPopup: vi.fn(), linkPopup: vi.fn(), signOut: vi.fn(), subscribe: vi.fn(), reauthCredential: vi.fn(), reauthPopup: vi.fn(),
}));
vi.mock('@/lib/firebase-client', () => ({ getFirebaseClient: () => Promise.resolve({ auth: mocks.auth, app: {} }) }));
vi.mock('firebase/auth', () => ({
  EmailAuthProvider: { credential: vi.fn((email, password) => ({ email, passwordMarker: password.length })) }, GoogleAuthProvider: class {},
  signInAnonymously: mocks.signInAnonymously, createUserWithEmailAndPassword: mocks.createUser,
  signInWithEmailAndPassword: mocks.signInEmail, linkWithCredential: mocks.linkCredential,
  signInWithPopup: mocks.signInPopup, linkWithPopup: mocks.linkPopup, signOut: mocks.signOut,
  onAuthStateChanged: mocks.subscribe,
  reauthenticateWithCredential: mocks.reauthCredential, reauthenticateWithPopup: mocks.reauthPopup,
}));

const anonymous = { uid: 'same-uid', isAnonymous: true } as User;
const registered = { uid: 'registered-uid', isAnonymous: false } as User;

describe('firebaseAuthAdapter', () => {
  beforeEach(() => vi.clearAllMocks());
  it('uses real anonymous sign-in operation', async () => { mocks.signInAnonymously.mockResolvedValue({ user: anonymous }); expect(await firebaseAuthAdapter.continueAsGuest()).toBe(anonymous); });
  it('links email credential to an anonymous user', async () => { mocks.linkCredential.mockResolvedValue({ user: registered }); await firebaseAuthAdapter.signUpWithEmail(anonymous, 'a@b.com', '123456'); expect(mocks.linkCredential).toHaveBeenCalledWith(anonymous, expect.anything()); expect(mocks.createUser).not.toHaveBeenCalled(); });
  it('creates an email user only without an anonymous session', async () => { mocks.createUser.mockResolvedValue({ user: registered }); await firebaseAuthAdapter.signUpWithEmail(null, 'a@b.com', '123456'); expect(mocks.createUser).toHaveBeenCalled(); });
  it('uses email sign-in for a logged-out user', async () => { mocks.signInEmail.mockResolvedValue({ user: registered }); await firebaseAuthAdapter.signInWithEmail(null, 'a@b.com', '123456'); expect(mocks.signInEmail).toHaveBeenCalled(); });
  it('does not silently discard an anonymous guest for email login', async () => { await expect(firebaseAuthAdapter.signInWithEmail(anonymous, 'a@b.com', '123456')).rejects.toMatchObject({ code: 'auth/guest-session-active' }); expect(mocks.signInEmail).not.toHaveBeenCalled(); });
  it('links Google to the anonymous user', async () => { mocks.linkPopup.mockResolvedValue({ user: registered }); await firebaseAuthAdapter.signInWithGoogle(anonymous); expect(mocks.linkPopup).toHaveBeenCalledWith(anonymous, expect.anything()); expect(mocks.signInPopup).not.toHaveBeenCalled(); });
  it('uses Google sign-in without an anonymous user', async () => { mocks.signInPopup.mockResolvedValue({ user: registered }); await firebaseAuthAdapter.signInWithGoogle(null); expect(mocks.signInPopup).toHaveBeenCalled(); });
  it('signs out without deleting an account', async () => { await firebaseAuthAdapter.signOut(); expect(mocks.signOut).toHaveBeenCalledWith(mocks.auth); });
  it('reauthenticates password accounts locally without sending the password to the API', async () => { const user={...registered,email:'a@b.com',providerData:[{providerId:'password'}]} as User; await firebaseAuthAdapter.reauthenticateForDeletion!(user,'secret'); expect(mocks.reauthCredential).toHaveBeenCalledWith(user,expect.anything()); });
  it('reauthenticates Google accounts with a popup', async () => { const user={...registered,providerData:[{providerId:'google.com'}]} as User; await firebaseAuthAdapter.reauthenticateForDeletion!(user); expect(mocks.reauthPopup).toHaveBeenCalledWith(user,expect.anything()); });
});
