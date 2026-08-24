import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository, SelectQueryBuilder } from 'typeorm';
import { Hadith, HadithBook, HadithBookmark, HadithCollection, HadithOriginalSource, HadithTopic, HadithTranslationSource } from '../entities/hadith.entities';

export interface HadithCursor { sequence: number; id: string }
export interface BookmarkCursor { createdAt: Date; id: string }
export interface HadithProjection {
  id: string; referenceKey: string; displayReference: string; collectionSequence: number;
  collectionCode: string; collectionName: string; collectionCompiler: string | null;
  bookCode: string | null; bookNumber: string | null; bookTitle: string | null;
  originalText: string | null; originalCode: string | null; originalName: string | null; originalSourceUrl: string | null; originalVersion: string | null; originalAttribution: string | null;
  translationText: string | null; translationCode: string | null; translationName: string | null; translator: string | null; languageCode: string | null; translationSourceUrl: string | null; translationAttribution: string | null;
  topicCodes: string[]; topicNames: string[]; isBookmarked: boolean; cursorCreatedAt?: Date; cursorId?: string;
}

@Injectable()
export class HadithRepository {
  constructor(
    @InjectRepository(HadithCollection) private readonly collections: Repository<HadithCollection>,
    @InjectRepository(HadithBook) private readonly books: Repository<HadithBook>,
    @InjectRepository(Hadith) private readonly hadiths: Repository<Hadith>,
    @InjectRepository(HadithOriginalSource) private readonly originalSources: Repository<HadithOriginalSource>,
    @InjectRepository(HadithTranslationSource) private readonly translationSources: Repository<HadithTranslationSource>,
    @InjectRepository(HadithTopic) private readonly topics: Repository<HadithTopic>,
    @InjectRepository(HadithBookmark) private readonly bookmarks: Repository<HadithBookmark>,
  ) {}

  listCollections() { return this.collections.find({ where: { status: 'ACTIVE' }, order: { code: 'ASC' } }); }
  findCollection(code: string) { return this.collections.findOneBy({ code, status: 'ACTIVE' }); }
  listBooks(collectionId: string) { return this.books.find({ where: { collectionId }, order: { sortOrder: 'ASC', id: 'ASC' } }); }
  listTranslationSources() { return this.translationSources.find({ where: { isActive: true }, order: { languageCode: 'ASC', code: 'ASC' } }); }
  listTopics() { return this.topics.createQueryBuilder('topic').where('topic.status = :active', { active: 'ACTIVE' }).orderBy('topic.sort_order', 'ASC', 'NULLS LAST').addOrderBy('topic.code', 'ASC').getMany(); }
  findOriginalSource(code?: string) { return code ? this.originalSources.findOneBy({ code, isActive: true }) : this.originalSources.findOneBy({ isActive: true, isDefault: true }); }
  findTranslationSource(code?: string) { return code ? this.translationSources.findOneBy({ code, isActive: true }) : this.translationSources.findOneBy({ isActive: true, isDefault: true }); }
  findActiveHadith(id: string) { return this.hadiths.createQueryBuilder('hadith').innerJoin('hadith.collection', 'collection').where('hadith.id = :id', { id }).andWhere('hadith.status = :active', { active: 'ACTIVE' }).andWhere('collection.status = :active', { active: 'ACTIVE' }).getOne(); }

  listHadiths(collectionId: string, userId: string, limit: number, filters: { bookCode?: string; topicCode?: string; originalSourceId?: string; translationSourceId?: string }, cursor?: HadithCursor) {
    const query = this.projection(userId, filters.originalSourceId, filters.translationSourceId).where('hadith.collection_id = :collectionId', { collectionId }).andWhere('hadith.status = :active', { active: 'ACTIVE' });
    if (filters.bookCode) query.andWhere('book.code = :bookCode', { bookCode: filters.bookCode });
    if (filters.topicCode) query.andWhere('EXISTS (SELECT 1 FROM hadith_topic_links ftl JOIN hadith_topics ft ON ft.id = ftl.topic_id WHERE ftl.hadith_id = hadith.id AND ft.code = :topicCode AND ft.status = :active)', { topicCode: filters.topicCode });
    if (cursor) query.andWhere(new Brackets((where) => where.where('hadith.collection_sequence > :sequence', cursor).orWhere('hadith.collection_sequence = :sequence AND hadith.id > :id', cursor)));
    return query.orderBy('hadith.collection_sequence', 'ASC').addOrderBy('hadith.id', 'ASC').take(limit).getRawMany<HadithProjection>();
  }

  detail(collectionId: string, referenceKey: string, userId: string, originalSourceId?: string, translationSourceId?: string) {
    return this.projection(userId, originalSourceId, translationSourceId).where('hadith.collection_id = :collectionId', { collectionId }).andWhere('hadith.reference_key = :referenceKey', { referenceKey }).andWhere('hadith.status = :active', { active: 'ACTIVE' }).getRawOne<HadithProjection>();
  }

  async addBookmark(userId: string, hadithId: string) { await this.bookmarks.createQueryBuilder().insert().values({ userId, hadithId }).orIgnore().execute(); }
  async removeBookmark(userId: string, hadithId: string) { await this.bookmarks.delete({ userId, hadithId }); }
  listBookmarks(userId: string, limit: number, sourceIds: { originalSourceId?: string; translationSourceId?: string }, cursor?: BookmarkCursor) {
    const query = this.projection(userId, sourceIds.originalSourceId, sourceIds.translationSourceId)
      .innerJoin('hadith_bookmarks', 'cursor_bookmark', 'cursor_bookmark.hadith_id = hadith.id AND cursor_bookmark.user_id = :userId', { userId })
      .where('hadith.status = :active', { active: 'ACTIVE' });
    if (cursor) query.andWhere(new Brackets((where) => where.where('cursor_bookmark.created_at < :createdAt', cursor).orWhere('cursor_bookmark.created_at = :createdAt AND cursor_bookmark.id < :id', cursor)));
    return query.addSelect('cursor_bookmark.created_at', 'cursorCreatedAt').addSelect('cursor_bookmark.id', 'cursorId').addGroupBy('cursor_bookmark.created_at').addGroupBy('cursor_bookmark.id').orderBy('cursor_bookmark.created_at', 'DESC').addOrderBy('cursor_bookmark.id', 'DESC').take(limit).getRawMany<HadithProjection>();
  }

  private projection(userId: string, originalSourceId?: string, translationSourceId?: string): SelectQueryBuilder<Hadith> {
    const query = this.hadiths.createQueryBuilder('hadith').innerJoin('hadith.collection', 'collection').leftJoin('hadith.book', 'book')
      .leftJoin('hadith_original_texts', 'original', 'original.hadith_id = hadith.id AND original.source_id = :originalSourceId', { originalSourceId: originalSourceId ?? null })
      .leftJoin('hadith_original_sources', 'os', 'os.id = original.source_id')
      .leftJoin('hadith_translations', 'translation', 'translation.hadith_id = hadith.id AND translation.source_id = :translationSourceId', { translationSourceId: translationSourceId ?? null })
      .leftJoin('hadith_translation_sources', 'ts', 'ts.id = translation.source_id')
      .leftJoin('hadith_topic_links', 'topic_link', 'topic_link.hadith_id = hadith.id').leftJoin('hadith_topics', 'topic', "topic.id = topic_link.topic_id AND topic.status = 'ACTIVE'")
      .leftJoin('hadith_bookmarks', 'personal_bookmark', 'personal_bookmark.hadith_id = hadith.id AND personal_bookmark.user_id = :userId', { userId })
      .select('hadith.id', 'id').addSelect('hadith.reference_key', 'referenceKey').addSelect('hadith.display_reference', 'displayReference').addSelect('hadith.collection_sequence', 'collectionSequence')
      .addSelect('collection.code', 'collectionCode').addSelect('collection.name', 'collectionName').addSelect('collection.compiler', 'collectionCompiler')
      .addSelect('book.code', 'bookCode').addSelect('book.book_number', 'bookNumber').addSelect('book.title', 'bookTitle')
      .addSelect('original.text', 'originalText').addSelect('os.code', 'originalCode').addSelect('os.name', 'originalName').addSelect('os.source_url', 'originalSourceUrl').addSelect('os.version', 'originalVersion').addSelect('os.attribution_text', 'originalAttribution')
      .addSelect('translation.text', 'translationText').addSelect('ts.code', 'translationCode').addSelect('ts.name', 'translationName').addSelect('ts.translator', 'translator').addSelect('ts.language_code', 'languageCode').addSelect('ts.source_url', 'translationSourceUrl').addSelect('ts.attribution_text', 'translationAttribution')
      .addSelect("COALESCE(array_agg(DISTINCT topic.code) FILTER (WHERE topic.code IS NOT NULL), '{}')", 'topicCodes').addSelect("COALESCE(array_agg(DISTINCT topic.name) FILTER (WHERE topic.name IS NOT NULL), '{}')", 'topicNames').addSelect('COUNT(personal_bookmark.id) > 0', 'isBookmarked')
      .groupBy('hadith.id').addGroupBy('collection.id').addGroupBy('book.id').addGroupBy('original.id').addGroupBy('os.id').addGroupBy('translation.id').addGroupBy('ts.id');
    return query;
  }
}
