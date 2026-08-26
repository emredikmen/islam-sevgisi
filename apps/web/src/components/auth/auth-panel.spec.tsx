import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthPanel } from './auth-panel';

const mocks = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn(), signInEmail: vi.fn(), signUpEmail: vi.fn(), google: vi.fn(), guest: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: mocks.replace, push: mocks.push }) }));
vi.mock('@/auth/auth-provider', () => ({ useAuth: () => ({ isAnonymous: false, signInWithEmail: mocks.signInEmail, signUpWithEmail: mocks.signUpEmail, signInWithGoogle: mocks.google, continueAsGuest: mocks.guest }) }));

describe('AuthPanel', () => {
  beforeEach(() => vi.clearAllMocks());
  it('renders accessible login labels and password semantics', () => { render(<AuthPanel mode="login" />); expect(screen.getByLabelText('E-posta')).toHaveAttribute('type', 'email'); expect(screen.getByLabelText('Parola')).toHaveAttribute('type', 'password'); expect(screen.getByLabelText('Parola')).toHaveAttribute('autocomplete', 'current-password'); });
  it('renders register password autocomplete', () => { render(<AuthPanel mode="register" />); expect(screen.getByLabelText('Parola')).toHaveAttribute('autocomplete', 'new-password'); });
  it('shows only implemented providers', () => { render(<AuthPanel mode="login" />); expect(screen.getByRole('button', { name: 'Google ile devam et' })).toBeVisible(); expect(screen.queryByText(/Apple|Telefon/)).not.toBeInTheDocument(); });
  it('submits email login', async () => { mocks.signInEmail.mockResolvedValue(undefined); render(<AuthPanel mode="login" />); fillAndSubmit(); await waitFor(() => expect(mocks.signInEmail).toHaveBeenCalledWith('user@example.com', '123456')); });
  it('submits email registration', async () => { mocks.signUpEmail.mockResolvedValue(undefined); render(<AuthPanel mode="register" />); fillAndSubmit(); await waitFor(() => expect(mocks.signUpEmail).toHaveBeenCalledWith('user@example.com', '123456')); });
  it('announces a safe operation error', async () => { mocks.signInEmail.mockRejectedValue(new Error('Giriş işlemi tamamlanamadı. Lütfen tekrar deneyin.')); render(<AuthPanel mode="login" />); fillAndSubmit(); expect(await screen.findByRole('alert')).toHaveTextContent('Giriş işlemi tamamlanamadı'); });
  it('disables submit while loading', async () => { mocks.signInEmail.mockReturnValue(new Promise(() => undefined)); render(<AuthPanel mode="login" />); fillAndSubmit(); expect(await screen.findByRole('button', { name: 'İşleniyor…' })).toBeDisabled(); });
  it('uses a safe internal return path after login', async () => { mocks.signInEmail.mockResolvedValue(undefined); render(<AuthPanel mode="login" returnTo="/profile/demo" />); fillAndSubmit(); await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith('/profile/demo')); });
  it('rejects an external return path', async () => { mocks.signInEmail.mockResolvedValue(undefined); render(<AuthPanel mode="login" returnTo="https://evil.example" />); fillAndSubmit(); await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith('/')); });
  it('offers explicit guest continuation', async () => { mocks.guest.mockResolvedValue(undefined); render(<AuthPanel mode="login" />); fireEvent.click(screen.getByRole('button', { name: 'Misafir olarak devam et' })); await waitFor(() => expect(mocks.guest).toHaveBeenCalledOnce()); });
});

function fillAndSubmit() { fireEvent.change(screen.getByLabelText('E-posta'), { target: { value: 'user@example.com' } }); fireEvent.change(screen.getByLabelText('Parola'), { target: { value: '123456' } }); fireEvent.click(screen.getByRole('button', { name: /Giriş Yap|Kayıt Ol/ })); }
