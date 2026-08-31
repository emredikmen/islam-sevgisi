import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { UserService } from '../../user/services/user.service';
import { QuranBookmarkQueryDto, TranslationQueryDto, UpdateQuranProgressDto } from '../dto/quran.dto';
import { QuranAyah, QuranTextSource, QuranTranslationSource } from '../entities/quran.entities';
import { QuranRepository } from '../repositories/quran.repository';

@Injectable()
export class QuranService {
  constructor(private readonly quran: QuranRepository, private readonly users: UserService) {}

  async listSurahs(identity: AuthenticatedIdentity) {
    await this.activeUser(identity);
    return (await this.quran.listSurahs()).map((surah) => this.mapSurah(surah));
  }
  async listTranslations(identity: AuthenticatedIdentity) {
    await this.activeUser(identity);
    return { items: (await this.quran.listSources()).map((source) => this.mapSource(source)) };
  }
  async getSurah(identity: AuthenticatedIdentity, number: number, query: TranslationQueryDto) {
    await this.activeUser(identity);
    const surah = await this.requireSurah(number);
    const source = await this.selectSource(query.translation);
    const ayahs = await this.quran.listAyahs(surah.id);
    const translations = source ? await this.quran.translationMap(ayahs.map((ayah) => ayah.id), source.id) : new Map<string, string>();
    return { ...this.mapSurah(surah), arabicSource: ayahs[0]?.arabicSource ? this.mapTextSource(ayahs[0].arabicSource) : null, translationSource: source ? this.mapSource(source) : null, ayahs: ayahs.map((ayah) => this.mapAyah(ayah, translations.get(ayah.id) ?? null)) };
  }
  async getAyah(identity: AuthenticatedIdentity, surahNumber: number, ayahNumber: number, query: TranslationQueryDto) {
    await this.activeUser(identity);
    const surah = await this.requireSurah(surahNumber);
    const ayah = await this.requireAyah(surah.id, ayahNumber);
    const source = await this.selectSource(query.translation);
    const translations = source ? await this.quran.translationMap([ayah.id], source.id) : new Map<string, string>();
    return { surah: this.mapSurah(surah), ...this.mapAyah(ayah, translations.get(ayah.id) ?? null), translationSource: source ? this.mapSource(source) : null, arabicSource: this.mapTextSource(ayah.arabicSource), transliterationSource: ayah.transliterationSource ? this.mapTextSource(ayah.transliterationSource) : null };
  }
  async getProgress(identity: AuthenticatedIdentity) {
    const user = await this.activeUser(identity);
    const progress = await this.quran.getProgress(user.id);
    return { progress: progress ? { surahNumber: progress.surah.surahNumber, ayahNumber: progress.ayah.ayahNumber, updatedAt: progress.updatedAt } : null };
  }
  async updateProgress(identity: AuthenticatedIdentity, dto: UpdateQuranProgressDto) {
    const user = await this.activeUser(identity);
    const surah = await this.requireSurah(dto.surahNumber);
    const ayah = await this.requireAyah(surah.id, dto.ayahNumber);
    const progress = await this.quran.saveProgress(user.id, surah.id, ayah.id);
    return { surahNumber: surah.surahNumber, ayahNumber: ayah.ayahNumber, updatedAt: progress.updatedAt };
  }
  async addBookmark(identity: AuthenticatedIdentity, surahNumber: number, ayahNumber: number) {
    const user = await this.activeUser(identity); const surah = await this.requireSurah(surahNumber); const ayah = await this.requireAyah(surah.id, ayahNumber);
    await this.quran.addBookmark(user.id, ayah.id);
  }
  async removeBookmark(identity: AuthenticatedIdentity, surahNumber: number, ayahNumber: number) {
    const user = await this.activeUser(identity); const surah = await this.requireSurah(surahNumber); const ayah = await this.requireAyah(surah.id, ayahNumber);
    await this.quran.removeBookmark(user.id, ayah.id);
  }
  async listBookmarks(identity: AuthenticatedIdentity, query: QuranBookmarkQueryDto) {
    const user = await this.activeUser(identity); const source = await this.selectSource(query.translation); const cursor = this.decodeCursor(query.cursor);
    const rows = await this.quran.listBookmarks(user.id, query.limit, cursor); const page = rows.slice(0, query.limit);
    const translations = source ? await this.quran.translationMap(page.map((row) => row.ayahId), source.id) : new Map<string, string>();
    const last = page.at(-1);
    return { items: page.map((row) => ({ surahNumber: row.ayah.surah.surahNumber, surahNameLatin: row.ayah.surah.nameLatin, ayahNumber: row.ayah.ayahNumber, arabicText: row.ayah.arabicText, transliteration: row.ayah.transliterationText, translation: translations.get(row.ayahId) ?? null, createdAt: row.createdAt })), nextCursor: rows.length > query.limit && last ? this.encodeCursor(last.createdAt, last.id) : null, translationSource: source ? this.mapSource(source) : null };
  }
  private activeUser(identity: AuthenticatedIdentity) { return this.users.requireActiveByFirebaseUid(identity.firebaseUid); }
  private async requireSurah(number: number) { const value = await this.quran.findSurah(number); if (!value) throw new NotFoundException('Surah not found'); return value; }
  private async requireAyah(surahId: number, number: number) { const value = await this.quran.findAyah(surahId, number); if (!value) throw new NotFoundException('Ayah not found'); return value; }
  private async selectSource(code?: string) { const source = await this.quran.findSource(code); if (code && !source) throw new BadRequestException('Requested translation is unavailable'); return source; }
  private mapSource(source: QuranTranslationSource) { return { code: source.code, name: source.name, translator: source.translator, languageCode: source.languageCode, source: source.publisher, version: source.version, attributionText: source.attributionText, isDefault: source.isDefault }; }
  private mapSurah(surah: { surahNumber: number; nameArabic: string; nameLatin: string; nameTurkish: string | null; ayahCount: number; revelationType: unknown; revelationOrder: number | null }) { return { number: surah.surahNumber, nameArabic: surah.nameArabic, nameLatin: surah.nameLatin, nameTurkish: surah.nameTurkish, ayahCount: surah.ayahCount, revelationType: surah.revelationType, revelationOrder: surah.revelationOrder }; }
  private mapTextSource(source: QuranTextSource) { return { code: source.code, name: source.name, publisher: source.publisher, sourceUrl: source.sourceUrl, licenseName: source.licenseName, licenseUrl: source.licenseUrl, version: source.version, attributionText: source.attributionText }; }
  private mapAyah(ayah: QuranAyah, translation: string | null) { return { number: ayah.ayahNumber, globalNumber: ayah.globalAyahNumber, arabicText: ayah.arabicText, transliteration: ayah.transliterationText, translation }; }
  private encodeCursor(createdAt: Date, id: string) { return Buffer.from(JSON.stringify({ createdAt: createdAt.toISOString(), id }), 'utf8').toString('base64url'); }
  private decodeCursor(value?: string): { createdAt: Date; id: string } | undefined {
    if (!value) return undefined;
    try { const data = JSON.parse(Buffer.from(value, 'base64url').toString('utf8')) as { createdAt?: unknown; id?: unknown }; const date = new Date(String(data.createdAt)); if (Number.isNaN(date.valueOf()) || typeof data.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(data.id)) throw new Error(); return { createdAt: date, id: data.id }; }
    catch { throw new BadRequestException('Pagination cursor is invalid'); }
  }
}
