import { apiFetch } from '@/lib/api-client';
import { prayerApi } from './prayer-api';

vi.mock('@/lib/api-client', () => ({ apiFetch: vi.fn() }));
const request = vi.mocked(apiFetch); const user = { uid: 'safe' } as never;

describe('prayerApi', () => {
  beforeEach(() => request.mockReset());
  it('uses the exact daily, range and qibla GET contracts without actor identity', async () => {
    request.mockResolvedValue(undefined as never);
    await prayerApi.daily(user, { latitude: 41, longitude: 29, date: '2026-08-29', timezone: 'Europe/Istanbul' });
    await prayerApi.range(user, { latitude: 41, longitude: 29, startDate: '2026-08-29', endDate: '2026-09-04', timezone: 'Europe/Istanbul' });
    await prayerApi.qibla(user, { latitude: 41, longitude: 29 });
    expect(request).toHaveBeenNthCalledWith(1, user, '/v1/prayer-times?latitude=41&longitude=29&date=2026-08-29&timezone=Europe%2FIstanbul');
    expect(request).toHaveBeenNthCalledWith(2, user, '/v1/prayer-times/range?latitude=41&longitude=29&startDate=2026-08-29&endDate=2026-09-04&timezone=Europe%2FIstanbul');
    expect(request).toHaveBeenNthCalledWith(3, user, '/v1/qibla?latitude=41&longitude=29');
    expect(request.mock.calls.flat().join('')).not.toMatch(/userId|actor/i);
  });
  it('uses backend-only location and district contracts',async()=>{request.mockResolvedValue(undefined as never);await prayerApi.countries(user);await prayerApi.cities(user,'2');await prayerApi.districts(user,'540');await prayerApi.districtDaily(user,{districtId:'1',date:'2026-08-30'});await prayerApi.districtRange(user,{districtId:'1',startDate:'2026-08-30',endDate:'2026-09-05'});expect(request).toHaveBeenNthCalledWith(1,user,'/v1/prayer-times/countries');expect(request).toHaveBeenNthCalledWith(2,user,'/v1/prayer-times/cities?countryId=2');expect(request).toHaveBeenNthCalledWith(3,user,'/v1/prayer-times/districts?cityId=540');expect(request.mock.calls.flat().join('')).not.toContain('ezanvakti.emushaf.net');});
});
