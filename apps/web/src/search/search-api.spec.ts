import { searchApi } from './search-api';

const request = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api-client', () => ({ apiFetch: request }));
const user = { getIdToken: vi.fn() } as never;

describe('searchApi', () => {
  it('encodes the exact query, selected types and supported limit without actor identity', async () => {
    request.mockResolvedValue({ query: 'dua & sabır', requestedTypes: ['QURAN'], sections: {} });
    await searchApi.search(user, 'dua & sabır', ['QURAN'], 20);
    expect(request).toHaveBeenCalledWith(user, '/v1/search?q=dua+%26+sab%C4%B1r&limitPerType=20&types=QURAN');
    expect(request.mock.calls[0][1]).not.toMatch(/userId|uid/i);
  });
});
