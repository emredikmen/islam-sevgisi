import { DataSource, EntityManager } from 'typeorm';
import { TANZIL_EXPECTED_AYAHS, TANZIL_SOURCE, TanzilDataset, TanzilImportStore, TanzilImportTransaction, TanzilSurah } from './tanzil-importer';

interface SourceRow { id: string; code: string; name: string; source_type: string; language_code: string | null; publisher: string | null; source_url: string | null; license_name: string | null; license_url: string | null; version: string | null; attribution_text: string | null; is_active: boolean; }
interface SurahRow { id: number; surah_number: number; ayah_count: number; revelation_order: number | null; name_arabic: string; name_latin: string; revelation_type: string; }
interface AyahRow { id: string; surah_number: number; ayah_number: number; arabic_text: string; source_code: string; }

class TypeOrmTanzilTransaction implements TanzilImportTransaction {
  constructor(private readonly manager: EntityManager) {}
  async resolveSource(): Promise<string> {
    const rows = await this.manager.query<SourceRow[]>('SELECT id, code, name, source_type, language_code, publisher, source_url, license_name, license_url, version, attribution_text, is_active FROM quran_text_sources WHERE code = $1', [TANZIL_SOURCE.code]);
    const existing = rows[0];
    if (existing) {
      const expected = TANZIL_SOURCE;
      if (existing.name !== expected.name || existing.source_type !== expected.sourceType || existing.language_code !== expected.languageCode || existing.publisher !== expected.publisher || existing.source_url !== expected.sourceUrl || existing.license_name !== expected.licenseName || existing.license_url !== expected.licenseUrl || existing.version !== expected.version || existing.attribution_text !== expected.attributionText || existing.is_active !== expected.isActive) throw new Error('Existing Tanzil source metadata conflicts with the deterministic source definition');
      return existing.id;
    }
    const inserted = await this.manager.query<Array<{ id: string }>>('INSERT INTO quran_text_sources (code, name, source_type, language_code, publisher, source_url, license_name, license_url, version, attribution_text, is_active) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id', [TANZIL_SOURCE.code, TANZIL_SOURCE.name, TANZIL_SOURCE.sourceType, TANZIL_SOURCE.languageCode, TANZIL_SOURCE.publisher, TANZIL_SOURCE.sourceUrl, TANZIL_SOURCE.licenseName, TANZIL_SOURCE.licenseUrl, TANZIL_SOURCE.version, TANZIL_SOURCE.attributionText, TANZIL_SOURCE.isActive]);
    return inserted[0].id;
  }
  async resolveSurahs(surahs: TanzilSurah[]): Promise<Map<number, number>> {
    const rows = await this.manager.query<SurahRow[]>('SELECT id, surah_number, ayah_count, revelation_order, name_arabic, name_latin, revelation_type FROM quran_surahs ORDER BY surah_number ASC');
    const existing = new Map(rows.map((row) => [row.surah_number, row])); const ids = new Map<number, number>();
    for (const surah of surahs) {
      const current = existing.get(surah.surahNumber);
      if (current) {
        if (current.ayah_count !== surah.ayahCount || current.revelation_order !== surah.revelationOrder || current.name_arabic !== surah.nameArabic || current.name_latin !== surah.nameLatin || current.revelation_type !== surah.revelationType) throw new Error(`Existing surah metadata integrity conflict at surah ${surah.surahNumber}`);
        ids.set(surah.surahNumber, current.id); continue;
      }
      await this.manager.query('INSERT INTO quran_surahs (id, surah_number, name_arabic, name_latin, name_turkish, revelation_type, ayah_count, revelation_order) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)', [surah.surahNumber, surah.surahNumber, surah.nameArabic, surah.nameLatin, null, surah.revelationType, surah.ayahCount, surah.revelationOrder]);
      ids.set(surah.surahNumber, surah.surahNumber);
    }
    return ids;
  }
  async importAyahs(dataset: TanzilDataset, sourceId: string, surahIds: Map<number, number>): Promise<{ inserted: number; unchanged: number }> {
    const existing = await this.manager.query<AyahRow[]>('SELECT a.id, s.surah_number, a.ayah_number, a.arabic_text, ts.code AS source_code FROM quran_ayahs a JOIN quran_surahs s ON s.id = a.surah_id JOIN quran_text_sources ts ON ts.id = a.arabic_text_source_id ORDER BY s.surah_number, a.ayah_number');
    const byReference = new Map(existing.map((row) => [`${row.surah_number}:${row.ayah_number}`, row]));
    let inserted = 0; let unchanged = 0;
    for (const ayah of dataset.ayahs) {
      const reference = `${ayah.surahNumber}:${ayah.ayahNumber}`; const current = byReference.get(reference);
      if (current) {
        if (current.source_code !== TANZIL_SOURCE.code || current.arabic_text !== ayah.arabicText) throw new Error(`Canonical Arabic text integrity conflict at ${reference}`);
        unchanged += 1; continue;
      }
      const surahId = surahIds.get(ayah.surahNumber); if (surahId === undefined) throw new Error(`Missing surah parent ${ayah.surahNumber}`);
      try {
        await this.manager.query('INSERT INTO quran_ayahs (surah_id, ayah_number, global_ayah_number, arabic_text, arabic_text_source_id) VALUES ($1,$2,$3,$4,$5)', [surahId, ayah.ayahNumber, ayah.globalAyahNumber, ayah.arabicText, sourceId]);
      } catch (error: unknown) {
        throw new Error(`Quran ayah insert failed at ${reference}: ${error instanceof Error ? error.message : 'unknown database error'}`);
      }
      inserted += 1;
    }
    return { inserted, unchanged };
  }
  async verifyImportedCount(sourceId: string): Promise<void> {
    const rows = await this.manager.query<Array<{ count: string }>>('SELECT COUNT(*)::text AS count FROM quran_ayahs WHERE arabic_text_source_id = $1', [sourceId]);
    if (Number(rows[0]?.count ?? 0) !== TANZIL_EXPECTED_AYAHS) throw new Error('Post-import Tanzil ayah count verification failed');
  }
}

export class TypeOrmTanzilStore implements TanzilImportStore {
  constructor(private readonly dataSource: DataSource) {}
  transaction<T>(work: (transaction: TanzilImportTransaction) => Promise<T>): Promise<T> { return this.dataSource.transaction((manager) => work(new TypeOrmTanzilTransaction(manager))); }
  async inspectCounts(): Promise<Record<string, number>> {
    const rows = await this.dataSource.query<Array<Record<string, string>>>('SELECT (SELECT COUNT(*) FROM quran_surahs)::text AS surahs, (SELECT COALESCE(SUM(ayah_count), 0) FROM quran_surahs)::text AS declared_ayahs, (SELECT COUNT(*) FROM quran_text_sources)::text AS text_sources, (SELECT COUNT(*) FROM quran_ayahs)::text AS ayahs, (SELECT COUNT(*) FROM quran_ayahs WHERE arabic_text_source_id IS NOT NULL)::text AS sourced_ayahs, (SELECT COUNT(*) FROM quran_translation_sources)::text AS translation_sources, (SELECT COUNT(*) FROM quran_translations)::text AS translations, (SELECT COUNT(*) FROM quran_ayahs WHERE transliteration IS NOT NULL)::text AS transliterations, (SELECT COUNT(*) FROM quran_text_sources WHERE code = $1)::text AS tanzil_sources, (SELECT COUNT(*) FROM quran_text_sources WHERE code = $1 AND is_active = TRUE)::text AS active_tanzil_sources, (SELECT COUNT(*) FROM quran_surahs s LEFT JOIN (SELECT surah_id, COUNT(*) AS actual FROM quran_ayahs GROUP BY surah_id) a ON a.surah_id = s.id WHERE s.ayah_count <> COALESCE(a.actual, 0))::text AS surah_count_mismatches', [TANZIL_SOURCE.code]);
    return Object.fromEntries(Object.entries(rows[0]).map(([key, value]) => [key, Number(value)]));
  }
}
