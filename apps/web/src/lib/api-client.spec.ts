import { afterEach, describe, expect, it, vi } from 'vitest';
import type { User } from 'firebase/auth';
import { ApiClientError, apiFetch } from './api-client';

vi.mock('./public-config', () => ({ getPublicWebConfig: () => ({ apiBaseUrl: 'http://localhost:3000' }) }));

const user = { getIdToken: vi.fn().mockResolvedValue('test-id-token') } as unknown as User;

describe('apiFetch', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); });
  it('attaches a transient bearer token', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, { ok: true })); vi.stubGlobal('fetch', fetchMock);
    await apiFetch(user, '/v1/me');
    expect(new Headers(fetchMock.mock.calls[0][1].headers).get('Authorization')).toBe('Bearer test-id-token');
  });
  it('does not persist or log the token', async () => {
    const log = vi.spyOn(console, 'log'); vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(200, {})));
    await apiFetch(user, '/v1/me');
    expect(log).not.toHaveBeenCalled(); expect(document.body.textContent).not.toContain('test-id-token');
  });
  it('rejects a missing Firebase user in a controlled way', async () => {
    await expect(apiFetch(null, '/v1/me')).rejects.toMatchObject({ status: 401 });
  });
  it('maps 401 to an authentication problem', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(401, { requestId: 'r1' })));
    await expect(apiFetch(user, '/v1/me')).rejects.toMatchObject({ status: 401, requestId: 'r1' });
  });
  it('keeps 403 distinct from unauthenticated state', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(403, {})));
    await expect(apiFetch(user, '/v1/me')).rejects.toMatchObject({ status: 403, message: 'Bu işlem hesabınız için kullanılamıyor.' });
  });
  it('maps conflict and rate limits separately', async () => {
    for (const status of [409, 429]) { vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(status, {}))); await expect(apiFetch(user, '/')).rejects.toMatchObject({ status }); }
  });
  it('returns a safe 5xx message with request id', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(500, { message: 'database secret', requestId: 'safe-id' })));
    await expect(apiFetch(user, '/')).rejects.toEqual(new ApiClientError(500, 'Sunucu isteği tamamlayamadı.', 'safe-id'));
  });
  it('adds JSON content type only when a body exists', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, {})); vi.stubGlobal('fetch', fetchMock);
    await apiFetch(user, '/', { method: 'POST', body: '{}' });
    expect(new Headers(fetchMock.mock.calls[0][1].headers).get('Content-Type')).toBe('application/json');
  });
});

function jsonResponse(status: number, body: unknown): Response { return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }); }
