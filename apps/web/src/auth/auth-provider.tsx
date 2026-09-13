'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { User } from 'firebase/auth';
import { ApiClientError, apiFetch } from '@/lib/api-client';
import { mapAuthError } from '@/lib/auth-errors';
import { firebaseAuthAdapter, type AuthAdapter } from './firebase-auth-adapter';
import type { ApplicationProfile, ApplicationUser, ProfileInput } from './types';

export type AuthStatus = 'bootstrapping' | 'unauthenticated' | 'ready' | 'error';

interface AuthContextValue {
  status: AuthStatus;
  firebaseUser: User | null;
  applicationUser: ApplicationUser | null;
  error: string | null;
  isAnonymous: boolean;
  isGuest: boolean;
  isRegistered: boolean;
  continueAsGuest(): Promise<void>;
  signUpWithEmail(email: string, password: string): Promise<void>;
  signInWithEmail(email: string, password: string): Promise<void>;
  signInWithGoogle(): Promise<void>;
  signOut(): Promise<void>;
  getIdToken(): Promise<string>;
  refreshApplicationUser(): Promise<void>;
  completeOnboarding(input: ProfileInput): Promise<void>;
  deleteAccount(password?:string):Promise<void>;
}

type ApiRequest = (user: User | null, path: string, init?: RequestInit) => Promise<unknown>;
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children, adapter = firebaseAuthAdapter, request = apiFetch }: { children: ReactNode; adapter?: AuthAdapter; request?: ApiRequest }) {
  const [status, setStatus] = useState<AuthStatus>('bootstrapping');
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [applicationUser, setApplicationUser] = useState<ApplicationUser | null>(null);
  const [error, setError] = useState<string | null>(null);
  const currentUserRef = useRef<User | null>(null);
  const syncRef = useRef<{ uid: string; promise: Promise<ApplicationUser> } | null>(null);

  const syncApplicationUser = useCallback(async (user: User): Promise<ApplicationUser> => {
    if (syncRef.current?.uid === user.uid) return syncRef.current.promise;
    const promise = (async () => {
      await request(user, '/v1/auth/session', { method: 'POST' });
      return await request(user, '/v1/me') as ApplicationUser;
    })();
    syncRef.current = { uid: user.uid, promise };
    try { return await promise; } finally { if (syncRef.current?.promise === promise) syncRef.current = null; }
  }, [request]);

  const resolveUser = useCallback(async (user: User | null) => {
    currentUserRef.current = user;
    setFirebaseUser(user);
    setError(null);
    if (!user) {
      setApplicationUser(null);
      setStatus('unauthenticated');
      return;
    }
    setStatus('bootstrapping');
    try {
      const resolved = await syncApplicationUser(user);
      if (currentUserRef.current?.uid !== user.uid) return;
      setApplicationUser(resolved);
      setStatus('ready');
    } catch (cause) {
      if (currentUserRef.current?.uid !== user.uid) return;
      setApplicationUser(null);
      setError(cause instanceof Error ? cause.message : 'Uygulama hesabı yüklenemedi.');
      setStatus('error');
    }
  }, [syncApplicationUser]);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;
    adapter.subscribe((user) => { if (active) void resolveUser(user); }, (cause) => {
      if (!active) return;
      setError(mapAuthError(cause));
      setStatus('error');
    }).then((cleanup) => { if (active) unsubscribe = cleanup; else cleanup(); }).catch((cause) => {
      if (!active) return;
      setError(cause instanceof Error ? cause.message : 'Kimlik doğrulama başlatılamadı.');
      setStatus('error');
    });
    return () => { active = false; unsubscribe?.(); };
  }, [adapter, resolveUser]);

  const run = useCallback(async (operation: () => Promise<User>) => {
    setError(null);
    try { await resolveUser(await operation()); }
    catch (cause) { const message = mapAuthError(cause); setError(message); throw new Error(message); }
  }, [resolveUser]);

  const refreshApplicationUser = useCallback(async () => {
    const user = currentUserRef.current;
    if (!user) return;
    syncRef.current = null;
    await resolveUser(user);
  }, [resolveUser]);

  const completeOnboarding = useCallback(async (input: ProfileInput) => {
    const user = currentUserRef.current;
    const profile = await request(user, '/v1/me/profile', { method: 'PATCH', body: JSON.stringify(input) }) as ApplicationProfile;
    setApplicationUser((current) => current ? { ...current, profile, onboardingRequired: false } : current);
  }, [request]);

  const value = useMemo<AuthContextValue>(() => ({
    status, firebaseUser, applicationUser, error,
    isAnonymous: firebaseUser?.isAnonymous ?? false,
    isGuest: applicationUser?.userType === 'GUEST',
    isRegistered: applicationUser?.userType === 'REGISTERED' && applicationUser.status === 'ACTIVE',
    continueAsGuest: () => run(() => adapter.continueAsGuest()),
    signUpWithEmail: (email, password) => run(() => adapter.signUpWithEmail(currentUserRef.current, email, password)),
    signInWithEmail: (email, password) => run(() => adapter.signInWithEmail(currentUserRef.current, email, password)),
    signInWithGoogle: () => run(() => adapter.signInWithGoogle(currentUserRef.current)),
    signOut: async () => { setError(null); await adapter.signOut(); setFirebaseUser(null); setApplicationUser(null); setStatus('unauthenticated'); },
    getIdToken: async () => { const user = currentUserRef.current; if (!user) throw new Error('Oturum bulunamadı.'); return user.getIdToken(); },
    refreshApplicationUser, completeOnboarding,
    deleteAccount:async(password)=>{const user=currentUserRef.current;if(!user)throw new Error('Oturum bulunamadı.');try{await request(user,'/v1/me/account',{method:'DELETE'});}catch(cause){if(cause instanceof ApiClientError&&cause.status===428&&adapter.reauthenticateForDeletion){await adapter.reauthenticateForDeletion(user,password);await request(user,'/v1/me/account',{method:'DELETE'});}else throw cause;}await adapter.signOut();currentUserRef.current=null;setFirebaseUser(null);setApplicationUser(null);setStatus('unauthenticated');},
  }), [adapter, applicationUser, completeOnboarding, error, firebaseUser, refreshApplicationUser, request, run, status]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}

export function useOptionalAuth(): AuthContextValue | null {
  return useContext(AuthContext);
}
