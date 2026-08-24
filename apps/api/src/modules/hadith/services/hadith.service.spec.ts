import { BadRequestException, NotFoundException } from '@nestjs/common';
import { UserType } from '@islam-sevgisi/shared';
import { HadithService } from './hadith.service';

const identity = { firebaseUid: 'uid', signInProvider: 'anonymous', isAnonymous: true };
const user = { id: '10000000-0000-4000-8000-000000000001', userType: UserType.GUEST };
const collection = { id: '20000000-0000-4000-8000-000000000001', code: 'fixture', name: 'Fixture', compiler: null };
const row = { id: '30000000-0000-4000-8000-000000000001', referenceKey: '1', displayReference: '1', collectionSequence: 1, collectionCode: 'fixture', collectionName: 'Fixture', collectionCompiler: null, bookCode: null, bookNumber: null, bookTitle: null, originalText: null, originalCode: null, originalName: null, originalSourceUrl: null, originalVersion: null, originalAttribution: null, translationText: null, translationCode: null, translationName: null, translator: null, languageCode: null, translationSourceUrl: null, translationAttribution: null, topicCodes: [], topicNames: [], isBookmarked: false };
const setup = () => {
  const repository = { listCollections: jest.fn().mockResolvedValue([collection]), findCollection: jest.fn().mockResolvedValue(collection), listBooks: jest.fn().mockResolvedValue([]), listTranslationSources: jest.fn().mockResolvedValue([]), listTopics: jest.fn().mockResolvedValue([]), findOriginalSource: jest.fn().mockResolvedValue(null), findTranslationSource: jest.fn().mockResolvedValue(null), listHadiths: jest.fn().mockResolvedValue([row]), detail: jest.fn().mockResolvedValue(row), findActiveHadith: jest.fn().mockResolvedValue(row), addBookmark: jest.fn(), removeBookmark: jest.fn(), listBookmarks: jest.fn().mockResolvedValue([]) };
  const users = { requireActiveByFirebaseUid: jest.fn().mockResolvedValue(user) };
  return { service: new HadithService(repository as never, users as never), repository, users };
};
describe('HadithService', () => {
  it.each([UserType.GUEST, UserType.REGISTERED])('allows active %s collection reads without UUID leakage', async (userType) => { const { service, users } = setup(); users.requireActiveByFirebaseUid.mockResolvedValue({ ...user, userType }); const result = await service.collections(identity); expect(result.items[0]).toEqual({ code: 'fixture', name: 'Fixture', compiler: null }); expect(result.items[0]).not.toHaveProperty('id'); });
  it('returns deterministic empty books for active collection', async () => expect((await setup().service.books(identity, 'fixture')).items).toEqual([]));
  it('returns 404 for unknown or inactive collection', async () => { const { service, repository } = setup(); repository.findCollection.mockResolvedValue(null); await expect(service.books(identity, 'missing')).rejects.toBeInstanceOf(NotFoundException); });
  it('returns original and translation null instead of fake religious content', async () => { const result = await setup().service.detail(identity, 'fixture', '1', {}); expect(result.original).toBeNull(); expect(result.translation).toBeNull(); });
  it('rejects unavailable explicit original and translation sources', async () => { const { service } = setup(); await expect(service.detail(identity, 'fixture', '1', { originalSource: 'missing' })).rejects.toBeInstanceOf(BadRequestException); await expect(service.detail(identity, 'fixture', '1', { translationSource: 'missing' })).rejects.toBeInstanceOf(BadRequestException); });
  it('returns 404 for unknown hadith detail', async () => { const { service, repository } = setup(); repository.detail.mockResolvedValue(null); await expect(service.detail(identity, 'fixture', 'none', {})).rejects.toBeInstanceOf(NotFoundException); });
  it.each([UserType.GUEST, UserType.REGISTERED])('allows active %s idempotent bookmark delegation', async (userType) => { const { service, users, repository } = setup(); users.requireActiveByFirebaseUid.mockResolvedValue({ ...user, userType }); await service.bookmark(identity, row.id); expect(repository.addBookmark).toHaveBeenCalledWith(user.id, row.id); });
  it('uses server-resolved user ownership for bookmark deletion', async () => { const { service, repository } = setup(); await service.unbookmark(identity, row.id); expect(repository.removeBookmark).toHaveBeenCalledWith(user.id, row.id); });
  it('rejects inactive hadith bookmark', async () => { const { service, repository } = setup(); repository.findActiveHadith.mockResolvedValue(null); await expect(service.bookmark(identity, row.id)).rejects.toBeInstanceOf(NotFoundException); });
  it('rejects malformed cursors before querying', async () => { const { service, repository } = setup(); await expect(service.list(identity, 'fixture', { limit: 20, cursor: 'invalid' })).rejects.toBeInstanceOf(BadRequestException); expect(repository.listHadiths).not.toHaveBeenCalled(); });
  it('lists private bookmarks through a single projection call', async () => { const { service, repository } = setup(); await service.bookmarks(identity, { limit: 20 }); expect(repository.listBookmarks).toHaveBeenCalledTimes(1); });
});
