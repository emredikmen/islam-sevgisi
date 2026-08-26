import type { User } from 'firebase/auth';
import { getPublicWebConfig } from './public-config';

interface ApiErrorBody {
  statusCode?: number;
  message?: string | string[];
  requestId?: string;
}

export class ApiClientError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly requestId?: string,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

const statusMessages: Record<number, string> = {
  401: 'Oturum doğrulanamadı. Lütfen yeniden giriş yapın.',
  403: 'Bu işlem hesabınız için kullanılamıyor.',
  409: 'İşlem mevcut bir kayıtla çakıştı.',
  429: 'Çok fazla istek gönderildi. Lütfen daha sonra tekrar deneyin.',
};

export async function apiFetch<T>(user: User | null, path: string, init: RequestInit = {}): Promise<T> {
  if (!user) throw new ApiClientError(401, statusMessages[401]);
  const token = await user.getIdToken();
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');

  const response = await fetch(`${getPublicWebConfig().apiBaseUrl}${path}`, { ...init, headers });
  const body = await parseBody(response);
  if (!response.ok) {
    const message = response.status >= 500
      ? 'Sunucu isteği tamamlayamadı.'
      : statusMessages[response.status] ?? firstMessage(body?.message) ?? 'İstek tamamlanamadı.';
    throw new ApiClientError(response.status, message, body?.requestId);
  }
  return body as T;
}

async function parseBody(response: Response): Promise<ApiErrorBody | undefined> {
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) return undefined;
  try { return await response.json() as ApiErrorBody; } catch { return undefined; }
}

function firstMessage(message: string | string[] | undefined): string | undefined {
  return Array.isArray(message) ? message[0] : message;
}
