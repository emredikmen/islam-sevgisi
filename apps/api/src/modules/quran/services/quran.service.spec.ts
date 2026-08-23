/* eslint-disable @typescript-eslint/no-unnecessary-type-assertion, @typescript-eslint/unbound-method */
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { UserStatus, UserType } from '@islam-sevgisi/shared';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { User } from '../../user/entities/user.entity';
import { UserService } from '../../user/services/user.service';
import { QuranAyah, QuranSurah, QuranTranslationSource } from '../entities/quran.entities';
import { QuranRepository } from '../repositories/quran.repository';
import { QuranService } from './quran.service';

describe('QuranService', () => {
  const identity: AuthenticatedIdentity = { firebaseUid: 'firebase-uid', signInProvider: 'anonymous', isAnonymous: true };
  const user = { id: '10000000-0000-4000-8000-000000000001', userType: UserType.GUEST, status: UserStatus.ACTIVE } as User;
  const surah = { id: 2, surahNumber: 2, nameArabic: 'fixture', nameLatin: 'Fixture', nameTurkish: null, ayahCount: 2, revelationType: 'MEDINAN', revelationOrder: 87 } as QuranSurah;
  const source = { id: '20000000-0000-4000-8000-000000000001', code: 'tr.fixture', name: 'Fixture', translator: null, languageCode: 'tr', version: null, attributionText: 'Test fixture', isDefault: true } as QuranTranslationSource;
  const ayah = { id: '30000000-0000-4000-8000-000000000001', surahId: 2, ayahNumber: 1, globalAyahNumber: 8, arabicText: 'fixture', transliterationText: 'fixture', surah, arabicSource: { code: 'tanzil-uthmani-1.1', name: 'Tanzil Quran Text - Uthmani', publisher: 'Tanzil Project', sourceUrl: 'https://tanzil.net/', licenseName: 'Creative Commons Attribution 3.0', licenseUrl: 'https://creativecommons.org/licenses/by/3.0/', version: '1.1', attributionText: 'Tanzil Project' }, transliterationSource: null } as QuranAyah;
  let repo: jest.Mocked<QuranRepository>;
  let users: jest.Mocked<UserService>;
  let service: QuranService;

  beforeEach(() => {
    repo = { listSurahs: jest.fn(), findSurah: jest.fn(), findAyah: jest.fn(), listAyahs: jest.fn(), listSources: jest.fn(), findSource: jest.fn(), translationMap: jest.fn(), getProgress: jest.fn(), saveProgress: jest.fn(), addBookmark: jest.fn(), removeBookmark: jest.fn(), listBookmarks: jest.fn() } as unknown as jest.Mocked<QuranRepository>;
    users = { requireActiveByFirebaseUid: jest.fn().mockResolvedValue(user) } as unknown as jest.Mocked<UserService>;
    service = new QuranService(repo, users);
    repo.findSurah.mockResolvedValue(surah); repo.findAyah.mockResolvedValue(ayah); repo.findSource.mockResolvedValue(source); repo.translationMap.mockResolvedValue(new Map([[ayah.id, 'translation']]));
  });

  it.each([UserType.GUEST, UserType.REGISTERED])('%s can list ordered surahs', async (userType) => {
    users.requireActiveByFirebaseUid.mockResolvedValue({ ...user, userType } as User); repo.listSurahs.mockResolvedValue([surah]);
    await expect(service.listSurahs(identity)).resolves.toEqual([expect.objectContaining({ number: 2 })]);
  });
  it('uses the authenticated Firebase identity', async () => { repo.listSurahs.mockResolvedValue([]); await service.listSurahs(identity); expect(users.requireActiveByFirebaseUid).toHaveBeenCalledWith('firebase-uid'); });
  it('lists only repository-provided active sources', async () => { repo.listSources.mockResolvedValue([source]); await expect(service.listTranslations(identity)).resolves.toEqual({ items: [expect.objectContaining({ code: 'tr.fixture' })] }); });
  it('selects the default source when code is absent', async () => { repo.listAyahs.mockResolvedValue([ayah]); await service.getSurah(identity, 2, {}); expect(repo.findSource).toHaveBeenCalledWith(undefined); });
  it('selects an explicit translation source', async () => { repo.listAyahs.mockResolvedValue([ayah]); await service.getSurah(identity, 2, { translation: 'tr.fixture' }); expect(repo.findSource).toHaveBeenCalledWith('tr.fixture'); });
  it('returns Arabic-only surah when default translation is absent', async () => { repo.findSource.mockResolvedValue(null); repo.listAyahs.mockResolvedValue([ayah]); const result = await service.getSurah(identity, 2, {}); expect(result.translationSource).toBeNull(); expect(result.ayahs[0].translation).toBeNull(); expect(repo.translationMap).not.toHaveBeenCalled(); });
  it('returns controlled error for unknown or inactive source', async () => { repo.findSource.mockResolvedValue(null); await expect(service.getSurah(identity, 2, { translation: 'missing' })).rejects.toBeInstanceOf(BadRequestException); });
  it('returns 404 for missing surah', async () => { repo.findSurah.mockResolvedValue(null); await expect(service.getSurah(identity, 3, {})).rejects.toBeInstanceOf(NotFoundException); });
  it('returns 404 for missing ayah', async () => { repo.findAyah.mockResolvedValue(null); await expect(service.getAyah(identity, 2, 999, {})).rejects.toBeInstanceOf(NotFoundException); });
  it('loads all surah translations in one batch', async () => { repo.listAyahs.mockResolvedValue([ayah, { ...ayah, id: '30000000-0000-4000-8000-000000000002', ayahNumber: 2 } as QuranAyah]); await service.getSurah(identity, 2, {}); expect(repo.translationMap).toHaveBeenCalledTimes(1); });
  it('does not expose internal IDs in surah responses', async () => { repo.listAyahs.mockResolvedValue([ayah]); const result = await service.getSurah(identity, 2, {}); expect(result).not.toHaveProperty('id'); expect(result.ayahs[0]).not.toHaveProperty('id'); });
  it('returns complete ayah source attribution', async () => { const result = await service.getAyah(identity, 2, 1, {}); expect(result.arabicSource).toEqual(expect.objectContaining({ code: 'tanzil-uthmani-1.1', publisher: 'Tanzil Project', sourceUrl: 'https://tanzil.net/', licenseName: 'Creative Commons Attribution 3.0' })); });
  it('returns null when progress does not exist', async () => { repo.getProgress.mockResolvedValue(null); await expect(service.getProgress(identity)).resolves.toEqual({ progress: null }); });
  it.each([UserType.GUEST, UserType.REGISTERED])('%s can update progress', async (userType) => { users.requireActiveByFirebaseUid.mockResolvedValue({ ...user, userType } as User); repo.saveProgress.mockResolvedValue({ updatedAt: new Date() } as never); await service.updateProgress(identity, { surahNumber: 2, ayahNumber: 1 }); expect(repo.saveProgress).toHaveBeenCalledWith(user.id, surah.id, ayah.id); });
  it('rejects progress for an invalid ayah', async () => { repo.findAyah.mockResolvedValue(null); await expect(service.updateProgress(identity, { surahNumber: 2, ayahNumber: 9 })).rejects.toBeInstanceOf(NotFoundException); });
  it.each([UserType.GUEST, UserType.REGISTERED])('%s can create an idempotent bookmark', async (userType) => { users.requireActiveByFirebaseUid.mockResolvedValue({ ...user, userType } as User); await service.addBookmark(identity, 2, 1); expect(repo.addBookmark).toHaveBeenCalledWith(user.id, ayah.id); });
  it('removes an existing or missing bookmark idempotently', async () => { await service.removeBookmark(identity, 2, 1); expect(repo.removeBookmark).toHaveBeenCalledWith(user.id, ayah.id); });
  it('rejects bookmark for an invalid ayah', async () => { repo.findAyah.mockResolvedValue(null); await expect(service.addBookmark(identity, 2, 9)).rejects.toBeInstanceOf(NotFoundException); });
  it('rejects malformed bookmark cursors', async () => { await expect(service.listBookmarks(identity, { limit: 20, cursor: 'invalid' })).rejects.toBeInstanceOf(BadRequestException); });
  it('loads bookmark translations in one batch', async () => { repo.listBookmarks.mockResolvedValue([{ id: '40000000-0000-4000-8000-000000000001', ayahId: ayah.id, ayah, createdAt: new Date() }] as never); await service.listBookmarks(identity, { limit: 20 }); expect(repo.translationMap).toHaveBeenCalledTimes(1); });
});
