import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useRegisteredAction } from './auth-gate';

const mocks = vi.hoisted(() => ({ push: vi.fn(), auth: { isRegistered: false, applicationUser: null as null | { status: string } } }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock('./auth-provider', () => ({ useAuth: () => mocks.auth }));

describe('useRegisteredAction', () => {
  beforeEach(() => { mocks.push.mockClear(); mocks.auth.isRegistered = false; mocks.auth.applicationUser = null; });
  it('allows a registered action', async () => { mocks.auth.isRegistered = true; const action = vi.fn(); const { result } = renderHook(() => useRegisteredAction('/')); await act(() => result.current(action)); expect(action).toHaveBeenCalledOnce(); expect(mocks.push).not.toHaveBeenCalled(); });
  it('opens registration for a guest or signed-out user', async () => { const action = vi.fn(); const { result } = renderHook(() => useRegisteredAction('/profile/demo')); await act(() => result.current(action)); expect(action).not.toHaveBeenCalled(); expect(mocks.push).toHaveBeenCalledWith('/register?returnTo=%2Fprofile%2Fdemo'); });
  it('blocks suspended protected actions without redirecting to login', async () => { mocks.auth.applicationUser = { status: 'SUSPENDED' }; const action = vi.fn(); const { result } = renderHook(() => useRegisteredAction('/')); expect(await act(() => result.current(action))).toBe(false); expect(action).not.toHaveBeenCalled(); expect(mocks.push).not.toHaveBeenCalled(); });
  it('does not call any domain mutation itself', async () => { const mutation = vi.fn(); const { result } = renderHook(() => useRegisteredAction('/')); await act(() => result.current(mutation)); expect(mutation).not.toHaveBeenCalled(); });
});
