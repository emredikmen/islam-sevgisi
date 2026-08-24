import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { UserService } from '../../user/services/user.service';
import { HadithBookmarkQueryDto, HadithListQueryDto, HadithSourceQueryDto } from '../dto/hadith.dto';
import { HadithOriginalSource, HadithTranslationSource } from '../entities/hadith.entities';
import { BookmarkCursor, HadithCursor, HadithProjection, HadithRepository } from '../repositories/hadith.repository';

@Injectable()
export class HadithService {
  constructor(private readonly hadiths: HadithRepository, private readonly users: UserService) {}
  async collections(identity: AuthenticatedIdentity) { await this.activeUser(identity); return { items: (await this.hadiths.listCollections()).map(({ code, name, compiler }) => ({ code, name, compiler })) }; }
  async books(identity: AuthenticatedIdentity, collectionCode: string) { await this.activeUser(identity); const collection = await this.collection(collectionCode); return { items: (await this.hadiths.listBooks(collection.id)).map(({ code, bookNumber, title }) => ({ code, bookNumber, title })) }; }
  async translations(identity: AuthenticatedIdentity) { await this.activeUser(identity); return { items: (await this.hadiths.listTranslationSources()).map((source) => this.translationSource(source)) }; }
  async topics(identity: AuthenticatedIdentity) { await this.activeUser(identity); return { items: (await this.hadiths.listTopics()).map(({ code, name }) => ({ code, name })) }; }
  async list(identity: AuthenticatedIdentity, collectionCode: string, query: HadithListQueryDto) {
    const user = await this.activeUser(identity); const collection = await this.collection(collectionCode); const sources = await this.sources(query); const cursor = this.decodeHadithCursor(query.cursor);
    const rows = await this.hadiths.listHadiths(collection.id, user.id, query.limit + 1, { bookCode: query.bookCode, topicCode: query.topicCode, originalSourceId: sources.original?.id, translationSourceId: sources.translation?.id }, cursor);
    const page = rows.slice(0, query.limit); const last = page.at(-1);
    return { items: page.map((row) => this.project(row)), nextCursor: rows.length > query.limit && last ? this.encode({ sequence: Number(last.collectionSequence), id: last.id }) : null };
  }
  async detail(identity: AuthenticatedIdentity, collectionCode: string, referenceKey: string, query: HadithSourceQueryDto) {
    const user = await this.activeUser(identity); const collection = await this.collection(collectionCode); const sources = await this.sources(query);
    const row = await this.hadiths.detail(collection.id, referenceKey, user.id, sources.original?.id, sources.translation?.id);
    if (!row) throw new NotFoundException('Hadith not found'); return this.project(row);
  }
  async bookmark(identity: AuthenticatedIdentity, hadithId: string) { const user = await this.activeUser(identity); await this.requireHadith(hadithId); await this.hadiths.addBookmark(user.id, hadithId); }
  async unbookmark(identity: AuthenticatedIdentity, hadithId: string) { const user = await this.activeUser(identity); await this.requireHadith(hadithId); await this.hadiths.removeBookmark(user.id, hadithId); }
  async bookmarks(identity: AuthenticatedIdentity, query: HadithBookmarkQueryDto) {
    const user = await this.activeUser(identity); const sources = await this.sources(query); const cursor = this.decodeBookmarkCursor(query.cursor);
    const rows = await this.hadiths.listBookmarks(user.id, query.limit + 1, { originalSourceId: sources.original?.id, translationSourceId: sources.translation?.id }, cursor); const page = rows.slice(0, query.limit); const last = page.at(-1);
    return { items: page.map((row) => this.project(row)), nextCursor: rows.length > query.limit && last?.cursorCreatedAt && last.cursorId ? this.encode({ createdAt: new Date(last.cursorCreatedAt).toISOString(), id: last.cursorId }) : null };
  }
  private activeUser(identity: AuthenticatedIdentity) { return this.users.requireActiveByFirebaseUid(identity.firebaseUid); }
  private async collection(code: string) { const value = await this.hadiths.findCollection(code); if (!value) throw new NotFoundException('Hadith collection not found'); return value; }
  private async requireHadith(id: string) { const value = await this.hadiths.findActiveHadith(id); if (!value) throw new NotFoundException('Hadith not found'); return value; }
  private async sources(query: HadithSourceQueryDto) {
    const [original, translation] = await Promise.all([this.hadiths.findOriginalSource(query.originalSource), this.hadiths.findTranslationSource(query.translationSource)]);
    if (query.originalSource && !original) throw new BadRequestException('Requested original source is unavailable');
    if (query.translationSource && !translation) throw new BadRequestException('Requested translation source is unavailable');
    return { original, translation };
  }
  private project(row: HadithProjection) {
    const topics = (row.topicCodes ?? []).map((code, index) => ({ code, name: row.topicNames[index] ?? code }));
    return { collection: { code: row.collectionCode, name: row.collectionName, compiler: row.collectionCompiler }, book: row.bookCode ? { code: row.bookCode, bookNumber: row.bookNumber, title: row.bookTitle } : null, reference: row.displayReference, referenceKey: row.referenceKey,
      original: row.originalText && row.originalCode ? { text: row.originalText, source: { code: row.originalCode, name: row.originalName, sourceUrl: row.originalSourceUrl, version: row.originalVersion, attributionText: row.originalAttribution } } : null,
      translation: row.translationText && row.translationCode ? { text: row.translationText, source: { code: row.translationCode, name: row.translationName, translator: row.translator, languageCode: row.languageCode, sourceUrl: row.translationSourceUrl, attributionText: row.translationAttribution } } : null,
      topics, isBookmarked: Boolean(row.isBookmarked) };
  }
  private originalSource(source: HadithOriginalSource) { return { code: source.code, name: source.name, sourceUrl: source.sourceUrl, version: source.version, attributionText: source.attributionText }; }
  private translationSource(source: HadithTranslationSource) { return { ...this.originalSource(source), translator: source.translator, languageCode: source.languageCode, licenseName: source.licenseName, licenseUrl: source.licenseUrl }; }
  private encode(value: object) { return Buffer.from(JSON.stringify(value), 'utf8').toString('base64url'); }
  private decodeHadithCursor(value?: string): HadithCursor | undefined { if (!value) return undefined; try { const data = JSON.parse(Buffer.from(value, 'base64url').toString('utf8')) as Partial<HadithCursor>; if (!Number.isInteger(data.sequence) || Number(data.sequence) < 1 || !this.uuid(data.id)) throw new Error(); return { sequence: Number(data.sequence), id: String(data.id) }; } catch { throw new BadRequestException('Pagination cursor is invalid'); } }
  private decodeBookmarkCursor(value?: string): BookmarkCursor | undefined { if (!value) return undefined; try { const data = JSON.parse(Buffer.from(value, 'base64url').toString('utf8')) as { createdAt?: unknown; id?: unknown }; const createdAt = new Date(String(data.createdAt)); if (Number.isNaN(createdAt.valueOf()) || !this.uuid(data.id)) throw new Error(); return { createdAt, id: String(data.id) }; } catch { throw new BadRequestException('Pagination cursor is invalid'); } }
  private uuid(value: unknown) { return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(value); }
}
