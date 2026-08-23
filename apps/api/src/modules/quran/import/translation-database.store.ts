import { DataSource, EntityManager } from 'typeorm';
import { TranslationImportStore, TranslationImportTransaction, TranslationRecord, VerifiedTranslationSource } from './translation-importer';

interface SourceRow { id: string; code: string; name: string; translator: string | null; language_code: string; publisher: string | null; source_url: string | null; license_name: string | null; license_url: string | null; version: string | null; attribution_text: string | null; is_active: boolean; is_default: boolean; }
interface AyahRow { id: string; surah_number: number; ayah_number: number; }
interface TranslationRow { ayah_id: string; text: string; }

class TypeOrmTranslationTransaction implements TranslationImportTransaction {
  constructor(private readonly manager: EntityManager) {}
  async resolveSource(source: VerifiedTranslationSource): Promise<string> {
    const rows = await this.manager.query<SourceRow[]>('SELECT id, code, name, translator, language_code, publisher, source_url, license_name, license_url, version, attribution_text, is_active, is_default FROM quran_translation_sources WHERE code = $1', [source.code]);
    const existing = rows[0];
    if (existing) {
      if (existing.name !== source.name || existing.translator !== source.translator || existing.language_code !== source.languageCode || existing.publisher !== source.publisher || existing.source_url !== source.sourceUrl || existing.license_name !== source.licenseName || existing.license_url !== source.licenseUrl || existing.version !== source.version || existing.attribution_text !== source.attributionText || !existing.is_active || existing.is_default !== source.isDefault) throw new Error('Existing translation source metadata conflicts with the verified definition');
      return existing.id;
    }
    const inserted = await this.manager.query<Array<{ id: string }>>('INSERT INTO quran_translation_sources (code, name, translator, language_code, publisher, source_url, license_name, license_url, version, attribution_text, is_active, is_default) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,TRUE,$11) RETURNING id', [source.code, source.name, source.translator, source.languageCode, source.publisher, source.sourceUrl, source.licenseName, source.licenseUrl, source.version, source.attributionText, source.isDefault]);
    return inserted[0].id;
  }
  async resolveAyahs(records: TranslationRecord[]): Promise<Map<string, string>> {
    return resolveAyahMap(this.manager, records);
  }
  async importTranslations(records: TranslationRecord[], sourceId: string, ayahIds: Map<string, string>) {
    const existing = await this.manager.query<TranslationRow[]>('SELECT ayah_id, text FROM quran_translations WHERE translation_source_id = $1', [sourceId]);
    const byAyah = new Map(existing.map((row) => [row.ayah_id, row.text])); let inserted = 0; let unchanged = 0;
    for (const record of records) {
      const reference = `${record.surahNumber}:${record.ayahNumber}`; const ayahId = ayahIds.get(reference); if (!ayahId) throw new Error(`Existing Quran ayah not found for ${reference}`);
      const current = byAyah.get(ayahId);
      if (current !== undefined) { if (current !== record.text) throw new Error(`Translation integrity conflict at ${reference}`); unchanged += 1; continue; }
      await this.manager.query('INSERT INTO quran_translations (ayah_id, translation_source_id, text) VALUES ($1,$2,$3)', [ayahId, sourceId, record.text]); inserted += 1;
    }
    return { inserted, unchanged };
  }
  async verifyImportedCount(sourceId: string, expected: number): Promise<void> {
    const rows = await this.manager.query<Array<{ count: string }>>('SELECT COUNT(*)::text AS count FROM quran_translations WHERE translation_source_id = $1', [sourceId]);
    if (Number(rows[0]?.count ?? 0) !== expected) throw new Error('Post-import translation count verification failed');
  }
  async verifyDefaultRule(source: VerifiedTranslationSource, sourceId: string): Promise<void> {
    if (!source.isDefault) return;
    const rows = await this.manager.query<Array<{ count: string }>>('SELECT COUNT(*)::text AS count FROM quran_translation_sources WHERE language_code = $1 AND is_active = TRUE AND is_default = TRUE AND id <> $2', [source.languageCode, sourceId]);
    if (Number(rows[0]?.count ?? 0) !== 0) throw new Error('Default translation source rule violated');
  }
}

async function resolveAyahMap(queryable: Pick<EntityManager, 'query'> | Pick<DataSource, 'query'>, records: TranslationRecord[]): Promise<Map<string, string>> {
  const rows = await queryable.query<AyahRow[]>('SELECT a.id, s.surah_number, a.ayah_number FROM quran_ayahs a JOIN quran_surahs s ON s.id = a.surah_id ORDER BY s.surah_number, a.ayah_number');
  const available = new Map(rows.map((row) => [`${row.surah_number}:${row.ayah_number}`, row.id]));
  const missing = records.find((record) => !available.has(`${record.surahNumber}:${record.ayahNumber}`));
  if (missing) throw new Error(`Existing Quran ayah not found for ${missing.surahNumber}:${missing.ayahNumber}`);
  if (available.size !== records.length) throw new Error(`Translation dataset does not cover the existing Quran structure (${records.length}/${available.size})`);
  return new Map(records.map((record) => { const key = `${record.surahNumber}:${record.ayahNumber}`; return [key, available.get(key)!]; }));
}

export class TypeOrmTranslationStore implements TranslationImportStore {
  constructor(private readonly dataSource: DataSource) {}
  async validateMappings(records: TranslationRecord[]): Promise<void> { await resolveAyahMap(this.dataSource, records); }
  transaction<T>(work: (transaction: TranslationImportTransaction) => Promise<T>): Promise<T> { return this.dataSource.transaction((manager) => work(new TypeOrmTranslationTransaction(manager))); }
  async inspectCounts(): Promise<{ sources: number; translations: number }> {
    const rows = await this.dataSource.query<Array<{ sources: string; translations: string }>>('SELECT (SELECT COUNT(*) FROM quran_translation_sources)::text AS sources, (SELECT COUNT(*) FROM quran_translations)::text AS translations');
    return { sources: Number(rows[0].sources), translations: Number(rows[0].translations) };
  }
}
