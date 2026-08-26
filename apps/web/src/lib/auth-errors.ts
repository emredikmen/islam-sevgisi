import { FirebaseError } from 'firebase/app';

const messages: Record<string, string> = {
  'auth/invalid-email': 'Geçerli bir e-posta adresi girin.',
  'auth/weak-password': 'Parolanız en az 6 karakter olmalıdır.',
  'auth/invalid-credential': 'E-posta veya parola hatalı.',
  'auth/wrong-password': 'E-posta veya parola hatalı.',
  'auth/user-disabled': 'Bu hesap şu anda kullanılamıyor.',
  'auth/popup-closed-by-user': 'Google ile giriş penceresi tamamlanmadan kapatıldı.',
  'auth/popup-blocked': 'Tarayıcı Google giriş penceresini engelledi. Açılır pencerelere izin verip tekrar deneyin.',
  'auth/network-request-failed': 'Ağ bağlantısı kurulamadı. Lütfen tekrar deneyin.',
  'auth/too-many-requests': 'Çok fazla deneme yapıldı. Lütfen daha sonra tekrar deneyin.',
  'auth/email-already-in-use': 'Bu e-posta başka bir hesapta kullanılıyor. Misafir oturumundan çıkıp mevcut hesabınızla giriş yapın.',
  'auth/credential-already-in-use': 'Bu hesap daha önce kullanılmış. Mevcut hesabınızla giriş yapmak için önce misafir oturumundan çıkın.',
  'auth/account-exists-with-different-credential': 'Bu e-posta farklı bir giriş yöntemiyle kullanılıyor.',
  'auth/guest-session-active': 'Mevcut hesabınıza giriş yapmak için önce misafir oturumundan çıkın.',
};

export function mapAuthError(error: unknown): string {
  const code = error instanceof FirebaseError
    ? error.code
    : typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  return messages[code] ?? 'Giriş işlemi tamamlanamadı. Lütfen tekrar deneyin.';
}

export class AuthFlowError extends Error {
  readonly code: string;
  constructor(code: string) {
    super(messages[code] ?? messages['auth/invalid-credential']);
    this.name = 'AuthFlowError';
    this.code = code;
  }
}
