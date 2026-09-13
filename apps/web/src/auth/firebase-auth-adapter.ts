import {
  EmailAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  linkWithCredential,
  linkWithPopup,
  onAuthStateChanged,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  type User,
} from 'firebase/auth';
import { getFirebaseClient } from '@/lib/firebase-client';
import { AuthFlowError } from '@/lib/auth-errors';

export interface AuthAdapter {
  subscribe(listener: (user: User | null) => void, onError: (error: unknown) => void): Promise<() => void>;
  continueAsGuest(): Promise<User>;
  signUpWithEmail(currentUser: User | null, email: string, password: string): Promise<User>;
  signInWithEmail(currentUser: User | null, email: string, password: string): Promise<User>;
  signInWithGoogle(currentUser: User | null): Promise<User>;
  signOut(): Promise<void>;
  reauthenticateForDeletion?(user:User,password?:string):Promise<void>;
}

export const firebaseAuthAdapter: AuthAdapter = {
  async subscribe(listener, onError) {
    const { auth } = await getFirebaseClient();
    return onAuthStateChanged(auth, listener, onError);
  },
  async continueAsGuest() {
    const { auth } = await getFirebaseClient();
    return (await signInAnonymously(auth)).user;
  },
  async signUpWithEmail(currentUser, email, password) {
    const credential = EmailAuthProvider.credential(email, password);
    if (currentUser?.isAnonymous) return (await linkWithCredential(currentUser, credential)).user;
    const { auth } = await getFirebaseClient();
    return (await createUserWithEmailAndPassword(auth, email, password)).user;
  },
  async signInWithEmail(currentUser, email, password) {
    if (currentUser?.isAnonymous) throw new AuthFlowError('auth/guest-session-active');
    const { auth } = await getFirebaseClient();
    return (await signInWithEmailAndPassword(auth, email, password)).user;
  },
  async signInWithGoogle(currentUser) {
    const provider = new GoogleAuthProvider();
    if (currentUser?.isAnonymous) return (await linkWithPopup(currentUser, provider)).user;
    const { auth } = await getFirebaseClient();
    return (await signInWithPopup(auth, provider)).user;
  },
  async signOut() {
    const { auth } = await getFirebaseClient();
    await signOut(auth);
  },
  async reauthenticateForDeletion(user,password){
    const providers=user.providerData.map(item=>item.providerId);
    if(user.isAnonymous)return;
    if(providers.includes('password')){
      if(!user.email||!password)throw new AuthFlowError('auth/password-required');
      await reauthenticateWithCredential(user,EmailAuthProvider.credential(user.email,password));return;
    }
    await reauthenticateWithPopup(user,new GoogleAuthProvider());
  },
};
