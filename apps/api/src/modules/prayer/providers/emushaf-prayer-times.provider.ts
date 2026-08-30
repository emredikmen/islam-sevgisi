import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DistrictPrayerDay, NormalizedPrayerDay, PrayerLocation, PrayerProviderInfo, PrayerProviderUnavailableError, PrayerTimesProvider, PrayerTimesRangeRequest, PrayerTimesRequest } from './prayer-times.provider';

type Fetcher = typeof fetch;
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/u;
const DATE = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/u;

@Injectable()
export class EmushafPrayerTimesProvider implements PrayerTimesProvider {
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  constructor(config: ConfigService, private readonly fetcher: Fetcher = fetch) {
    this.baseUrl = config.get<string>('EMUSHAF_PRAYER_TIMES_BASE_URL', 'https://ezanvakti.emushaf.net').replace(/\/$/u, '');
    this.timeoutMs = config.get<number>('EMUSHAF_PRAYER_TIMES_TIMEOUT_MS', 8000);
  }
  getProviderInfo(): PrayerProviderInfo { return { code: 'emushaf', name: 'Ezan Vakti (Diyanet verileri)', sourceUrl: this.baseUrl }; }
  getDailyTimes(request: PrayerTimesRequest): Promise<NormalizedPrayerDay> { void request; throw new PrayerProviderUnavailableError('Coordinate lookup is not supported'); }
  getDateRangeTimes(request: PrayerTimesRangeRequest): Promise<NormalizedPrayerDay[]> { void request; throw new PrayerProviderUnavailableError('Coordinate lookup is not supported'); }
  async listCountries(): Promise<PrayerLocation[]> { return this.locations('/ulkeler', 'UlkeID', 'UlkeAdi'); }
  async listCities(countryId: string): Promise<PrayerLocation[]> { return this.locations(`/sehirler/${encodeURIComponent(countryId)}`, 'SehirID', 'SehirAdi'); }
  async listDistricts(cityId: string): Promise<PrayerLocation[]> { return this.locations(`/ilceler/${encodeURIComponent(cityId)}`, 'IlceID', 'IlceAdi'); }
  async getDistrictTimes(districtId: string): Promise<DistrictPrayerDay[]> {
    const payload = await this.request(`/vakitler/${encodeURIComponent(districtId)}`);
    if (!Array.isArray(payload)) throw new PrayerProviderUnavailableError('Unexpected provider payload');
    return payload.map((item) => this.mapDay(item));
  }
  private async locations(path: string, idKey: string, nameKey: string): Promise<PrayerLocation[]> {
    const payload = await this.request(path);
    if (!Array.isArray(payload)) throw new PrayerProviderUnavailableError('Unexpected provider payload');
    return payload.map((item) => {
      const row = this.record(item); const id = row[idKey]; const name = row[nameKey];
      if (typeof id !== 'string' || !/^\d+$/u.test(id) || typeof name !== 'string' || !name.trim()) throw new PrayerProviderUnavailableError('Unexpected provider payload');
      return { id, name: this.title(name) };
    });
  }
  private mapDay(value: unknown): DistrictPrayerDay {
    const row = this.record(value);
    const rawDate = row.MiladiTarihKisa ?? row.MiladiTarih;
    if (typeof rawDate !== 'string') throw new PrayerProviderUnavailableError('Unexpected provider payload');
    const match = DATE.exec(rawDate.trim());
    if (!match) throw new PrayerProviderUnavailableError('Unexpected provider date');
    const date = `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`;
    const times = { imsak: row.Imsak, sunrise: row.Gunes, dhuhr: row.Ogle, asr: row.Ikindi, maghrib: row.Aksam, isha: row.Yatsi };
    if (Object.values(times).some((time) => typeof time !== 'string' || !CLOCK.test(time))) throw new PrayerProviderUnavailableError('Unexpected provider times');
    return { date, times: times as DistrictPrayerDay['times'] };
  }
  private async request(path: string): Promise<unknown> {
    const controller = new AbortController(); const timeout = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await this.fetcher(`${this.baseUrl}${path}`, { signal: controller.signal, headers: { accept: 'application/json' } });
      if (!response.ok) throw new PrayerProviderUnavailableError('Provider request failed');
      try { return await response.json() as unknown; } catch { throw new PrayerProviderUnavailableError('Provider returned malformed JSON'); }
    } catch (error) {
      if (error instanceof PrayerProviderUnavailableError) throw error;
      throw new PrayerProviderUnavailableError('Provider network request failed');
    } finally { clearTimeout(timeout); }
  }
  private record(value: unknown): Record<string, unknown> { if (!value || typeof value !== 'object' || Array.isArray(value)) throw new PrayerProviderUnavailableError('Unexpected provider payload'); return value as Record<string, unknown>; }
  private title(value: string): string { return value.trim().toLocaleLowerCase('tr-TR').replace(/(^|\s)\S/gu, (letter) => letter.toLocaleUpperCase('tr-TR')); }
}
