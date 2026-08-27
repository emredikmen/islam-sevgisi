import { quranApi } from './quran-api';
import { apiFetch } from '@/lib/api-client';
vi.mock('@/lib/api-client', () => ({ apiFetch: vi.fn() }));
const request = vi.mocked(apiFetch); const user = { uid: 'safe' } as never;
describe('quranApi', () => {
  beforeEach(() => request.mockReset());
  it('uses the exact authenticated read endpoints without actor identity', async () => { request.mockResolvedValueOnce([]).mockResolvedValueOnce({}); await quranApi.listSurahs(user); await quranApi.getSurah(user, 2); expect(request).toHaveBeenNthCalledWith(1, user, '/v1/quran/surahs'); expect(request).toHaveBeenNthCalledWith(2, user, '/v1/quran/surahs/2'); });
});
