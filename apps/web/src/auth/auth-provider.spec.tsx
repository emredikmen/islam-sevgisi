import { act, render, screen, waitFor } from '@testing-library/react';
import { useEffect } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { User } from 'firebase/auth';
import { AuthProvider, useAuth } from './auth-provider';
import type { AuthAdapter } from './firebase-auth-adapter';
import type { ApplicationUser } from './types';

const guest: ApplicationUser = { userType: 'GUEST', status: 'ACTIVE', email: null, phoneNumber: null, profile: null, onboardingRequired: false };
const registered: ApplicationUser = { ...guest, userType: 'REGISTERED', email: 'user@example.com' };
const anonymousUser = { uid: 'anonymous-uid', isAnonymous: true, getIdToken: vi.fn().mockResolvedValue('token') } as unknown as User;
const registeredUser = { uid: 'registered-uid', isAnonymous: false, getIdToken: vi.fn().mockResolvedValue('token') } as unknown as User;

function Probe({ onReady }: { onReady?: (auth: ReturnType<typeof useAuth>) => void }) {
  const auth = useAuth(); useEffect(() => { onReady?.(auth); }, [auth, onReady]);
  return <div>{auth.status}|{auth.isGuest ? 'guest' : auth.isRegistered ? 'registered' : 'none'}|{auth.applicationUser?.status}</div>;
}

function setup() {
  let listener: (user: User | null) => void = () => undefined;
  const cleanup = vi.fn();
  const adapter: AuthAdapter = {
    subscribe: vi.fn(async (next) => { listener = next; return cleanup; }),
    continueAsGuest: vi.fn(async () => anonymousUser), signUpWithEmail: vi.fn(async () => registeredUser),
    signInWithEmail: vi.fn(async () => registeredUser), signInWithGoogle: vi.fn(async () => registeredUser), signOut: vi.fn(async () => undefined),
  };
  const request = vi.fn(async (_user: User | null, path: string) => path === '/v1/me' ? guest : undefined);
  return { adapter, request, emit: (user: User | null) => act(() => listener(user)), cleanup };
}

describe('AuthProvider', () => {
  it('starts in the bootstrapping state', () => { const { adapter, request } = setup(); render(<AuthProvider adapter={adapter} request={request}><Probe /></AuthProvider>); expect(screen.getByText(/bootstrapping/)).toBeVisible(); });
  it('represents no Firebase user without forcing anonymous auth', async () => { const s = setup(); render(<AuthProvider adapter={s.adapter} request={s.request}><Probe /></AuthProvider>); s.emit(null); await screen.findByText('unauthenticated|none|'); expect(s.adapter.continueAsGuest).not.toHaveBeenCalled(); });
  it('maps an anonymous Firebase user through backend guest semantics', async () => { const s = setup(); render(<AuthProvider adapter={s.adapter} request={s.request}><Probe /></AuthProvider>); s.emit(anonymousUser); await screen.findByText('ready|guest|ACTIVE'); expect(s.request).toHaveBeenNthCalledWith(1, anonymousUser, '/v1/auth/session', { method: 'POST' }); });
  it('maps a registered user from backend state', async () => { const s = setup(); s.request.mockImplementation(async (_user, path) => path === '/v1/me' ? registered : undefined); render(<AuthProvider adapter={s.adapter} request={s.request}><Probe /></AuthProvider>); s.emit(registeredUser); await screen.findByText('ready|registered|ACTIVE'); });
  it('cleans up the auth listener', async () => { const s = setup(); const view = render(<AuthProvider adapter={s.adapter} request={s.request}><Probe /></AuthProvider>); await waitFor(() => expect(s.adapter.subscribe).toHaveBeenCalled()); view.unmount(); await waitFor(() => expect(s.cleanup).toHaveBeenCalled()); });
  it('does not duplicate session sync for one auth emission', async () => { const s = setup(); render(<AuthProvider adapter={s.adapter} request={s.request}><Probe /></AuthProvider>); s.emit(anonymousUser); await screen.findByText('ready|guest|ACTIVE'); expect(s.request.mock.calls.filter((call) => call[1] === '/v1/auth/session')).toHaveLength(1); });
  it('continues as guest only when explicitly requested', async () => { const s = setup(); let latest!: ReturnType<typeof useAuth>; render(<AuthProvider adapter={s.adapter} request={s.request}><Probe onReady={(auth) => { latest = auth; }} /></AuthProvider>); s.emit(null); await screen.findByText('unauthenticated|none|'); await act(() => latest.continueAsGuest()); expect(s.adapter.continueAsGuest).toHaveBeenCalledOnce(); });
  it('logout clears registered state and never calls account deletion', async () => { const s = setup(); s.request.mockImplementation(async (_user, path) => path === '/v1/me' ? registered : undefined); let latest!: ReturnType<typeof useAuth>; render(<AuthProvider adapter={s.adapter} request={s.request}><Probe onReady={(auth) => { latest = auth; }} /></AuthProvider>); s.emit(registeredUser); await screen.findByText('ready|registered|ACTIVE'); await act(() => latest.signOut()); expect(s.adapter.signOut).toHaveBeenCalledOnce(); expect(screen.getByText('unauthenticated|none|')).toBeVisible(); });
  it('represents suspended users as not registered for protected actions', async () => { const s = setup(); s.request.mockImplementation(async (_user, path) => path === '/v1/me' ? { ...registered, status: 'SUSPENDED' } : undefined); render(<AuthProvider adapter={s.adapter} request={s.request}><Probe /></AuthProvider>); s.emit(registeredUser); await screen.findByText('ready|none|SUSPENDED'); });
});
