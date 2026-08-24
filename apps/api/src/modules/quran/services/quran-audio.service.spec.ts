import { NotFoundException } from '@nestjs/common';
import { UserType } from '@islam-sevgisi/shared';
import { QuranAudioService } from './quran-audio.service';

const identity = { firebaseUid: 'uid', signInProvider: 'anonymous', isAnonymous: true };
const reciter = { id: '10000000-0000-4000-8000-000000000001', code: 'fixture-reciter', displayName: 'Fixture Reciter', nameArabic: null, countryCode: null, status: 'ACTIVE' };
const source = { id: '20000000-0000-4000-8000-000000000001', code: 'fixture-source', name: 'Fixture Source', provider: 'Fixture', sourceUrl: 'https://example.test/source', licenseName: null, licenseUrl: null, version: '1', attributionText: null, isActive: true };
const track = { id: '30000000-0000-4000-8000-000000000001', surahId: 1, reciterId: reciter.id, sourceId: source.id, storageKey: 'quran/1.mp3', externalUrl: null, mimeType: 'audio/mpeg', durationMs: 1000, checksumSha256: null, status: 'ACTIVE', reciter, source };
const setup = () => {
  const audio = { listReciters: jest.fn().mockResolvedValue([reciter]), findReciter: jest.fn().mockResolvedValue(reciter), listTracks: jest.fn().mockResolvedValue([track]) };
  const quran = { findSurah: jest.fn().mockResolvedValue({ id: 1, surahNumber: 1 }) }; const users = { requireActiveByFirebaseUid: jest.fn().mockResolvedValue({ id: 'user', userType: UserType.GUEST }) }; const urls = { resolve: jest.fn().mockReturnValue('https://media.example.test/quran/1.mp3') };
  return { service: new QuranAudioService(audio as never, quran as never, users as never, urls as never), audio, quran, users, urls };
};
describe('QuranAudioService', () => {
  it.each([UserType.GUEST, UserType.REGISTERED])('allows active %s reciter listing', async (userType) => { const { service, users } = setup(); users.requireActiveByFirebaseUid.mockResolvedValue({ id: 'user', userType }); const result = await service.reciters(identity); expect(result.items[0]).toEqual({ code: reciter.code, displayName: reciter.displayName, nameArabic: null, countryCode: null }); expect(result.items[0]).not.toHaveProperty('id'); });
  it('supports an empty production-style reciter list', async () => { const { service, audio } = setup(); audio.listReciters.mockResolvedValue([]); await expect(service.reciters(identity)).resolves.toEqual({ items: [] }); });
  it('returns tracks for a valid surah in one repository call', async () => { const { service, audio } = setup(); const result = await service.tracks(identity, 1, {}); expect(audio.listTracks).toHaveBeenCalledTimes(1); expect(result.surahNumber).toBe(1); });
  it('filters by explicit active reciter', async () => { const { service, audio } = setup(); await service.tracks(identity, 1, { reciter: reciter.code }); expect(audio.findReciter).toHaveBeenCalledWith(reciter.code); expect(audio.listTracks).toHaveBeenCalledWith(1, reciter.id); });
  it('returns 404 for unknown surah', async () => { const { service, quran } = setup(); quran.findSurah.mockResolvedValue(null); await expect(service.tracks(identity, 114, {})).rejects.toBeInstanceOf(NotFoundException); });
  it('returns 404 for unknown explicit reciter', async () => { const { service, audio } = setup(); audio.findReciter.mockResolvedValue(null); await expect(service.tracks(identity, 1, { reciter: 'unknown' })).rejects.toBeInstanceOf(NotFoundException); });
  it('projects provenance, mime, duration and playback URL without locators or FKs', async () => { const result = await setup().service.tracks(identity, 1, {}); const item = result.items[0]; expect(item).toMatchObject({ mimeType: 'audio/mpeg', durationMs: 1000, playbackUrl: 'https://media.example.test/quran/1.mp3', source: { code: 'fixture-source' } }); expect(item).not.toHaveProperty('storageKey'); expect(item).not.toHaveProperty('externalUrl'); expect(item).not.toHaveProperty('reciterId'); expect(item).not.toHaveProperty('sourceId'); });
  it('supports empty audio availability', async () => { const { service, audio } = setup(); audio.listTracks.mockResolvedValue([]); await expect(service.tracks(identity, 1, {})).resolves.toEqual({ surahNumber: 1, items: [] }); });
});
