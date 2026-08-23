import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';
import { QuranAyah, QuranBookmark, QuranProgress, QuranSurah, QuranTranslationSource } from '../entities/quran.entities';

@Injectable()
export class QuranRepository {
  constructor(
    @InjectRepository(QuranSurah) private readonly surahs: Repository<QuranSurah>,
    @InjectRepository(QuranAyah) private readonly ayahs: Repository<QuranAyah>,
    @InjectRepository(QuranTranslationSource) private readonly sources: Repository<QuranTranslationSource>,
    @InjectRepository(QuranProgress) private readonly progress: Repository<QuranProgress>,
    @InjectRepository(QuranBookmark) private readonly bookmarks: Repository<QuranBookmark>,
  ) {}

  listSurahs(): Promise<QuranSurah[]> { return this.surahs.find({ order: { surahNumber: 'ASC' } }); }
  findSurah(number: number): Promise<QuranSurah | null> { return this.surahs.findOneBy({ surahNumber: number }); }
  findAyah(surahId: number, ayahNumber: number): Promise<QuranAyah | null> {
    return this.ayahs.findOne({ where: { surahId, ayahNumber }, relations: { arabicSource: true, transliterationSource: true } });
  }
  listAyahs(surahId: number): Promise<QuranAyah[]> { return this.ayahs.find({ where: { surahId }, relations: { arabicSource: true }, order: { ayahNumber: 'ASC' } }); }
  listSources(): Promise<QuranTranslationSource[]> { return this.sources.find({ where: { isActive: true }, order: { languageCode: 'ASC', name: 'ASC' } }); }
  findSource(code?: string): Promise<QuranTranslationSource | null> {
    return code ? this.sources.findOneBy({ code, isActive: true }) : this.sources.findOneBy({ languageCode: 'tr', isDefault: true, isActive: true });
  }
  async translationMap(ayahIds: string[], sourceId: string): Promise<Map<string, string>> {
    if (ayahIds.length === 0) return new Map();
    const rows = await this.ayahs.manager.createQueryBuilder().select('t.ayah_id', 'ayahId').addSelect('t.text', 'text')
      .from('quran_translations', 't').where('t.translation_source_id = :sourceId', { sourceId }).andWhere('t.ayah_id IN (:...ayahIds)', { ayahIds }).getRawMany<{ ayahId: string; text: string }>();
    return new Map(rows.map((row) => [row.ayahId, row.text]));
  }
  getProgress(userId: string): Promise<QuranProgress | null> { return this.progress.findOne({ where: { userId }, relations: { surah: true, ayah: true } }); }
  async saveProgress(userId: string, surahId: number, ayahId: string): Promise<QuranProgress> {
    await this.progress.upsert({ userId, surahId, ayahId }, ['userId']);
    return (await this.progress.findOneBy({ userId }))!;
  }
  async addBookmark(userId: string, ayahId: string): Promise<void> { await this.bookmarks.createQueryBuilder().insert().values({ userId, ayahId }).orIgnore().execute(); }
  async removeBookmark(userId: string, ayahId: string): Promise<void> { await this.bookmarks.delete({ userId, ayahId }); }
  async listBookmarks(userId: string, limit: number, cursor?: { createdAt: Date; id: string }): Promise<QuranBookmark[]> {
    const query = this.bookmarks.createQueryBuilder('bookmark').leftJoinAndSelect('bookmark.ayah', 'ayah').leftJoinAndSelect('ayah.surah', 'surah')
      .where('bookmark.user_id = :userId', { userId }).orderBy('bookmark.created_at', 'DESC').addOrderBy('bookmark.id', 'DESC').take(limit + 1);
    if (cursor) query.andWhere(new Brackets((where) => where.where('bookmark.created_at < :createdAt', cursor).orWhere('bookmark.created_at = :createdAt AND bookmark.id < :id', cursor)));
    return query.getMany();
  }
}
