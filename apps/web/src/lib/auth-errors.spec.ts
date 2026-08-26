import { describe, expect, it } from 'vitest';
import { mapAuthError } from './auth-errors';

describe('mapAuthError', () => {
  it.each([
    ['auth/invalid-email', 'Geçerli bir e-posta'],
    ['auth/weak-password', 'en az 6'],
    ['auth/invalid-credential', 'E-posta veya parola hatalı'],
    ['auth/user-disabled', 'kullanılamıyor'],
    ['auth/popup-closed-by-user', 'kapatıldı'],
    ['auth/popup-blocked', 'engelledi'],
    ['auth/network-request-failed', 'Ağ bağlantısı'],
    ['auth/too-many-requests', 'Çok fazla'],
    ['auth/credential-already-in-use', 'misafir oturumundan çıkın'],
    ['auth/email-already-in-use', 'başka bir hesapta'],
  ])('maps %s without exposing raw Firebase text', (code, copy) => {
    const result = mapAuthError({ code, message: 'raw firebase credential token' });
    expect(result).toContain(copy); expect(result).not.toContain('raw firebase');
  });
  it('uses a safe generic unknown error', () => expect(mapAuthError(new Error('password=secret'))).toBe('Giriş işlemi tamamlanamadı. Lütfen tekrar deneyin.'));
});
