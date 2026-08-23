import { createHash } from 'node:crypto';

export const TANZIL_IMPORTER_VERSION = '1';
export const TANZIL_EXPECTED_SURAHS = 114;
export const TANZIL_EXPECTED_AYAHS = 6236;
export const TANZIL_SOURCE = Object.freeze({
  code: 'tanzil-uthmani-1.1', name: 'Tanzil Quran Text - Uthmani', sourceType: 'ARABIC', languageCode: 'ar',
  publisher: 'Tanzil Project', sourceUrl: 'https://tanzil.net/', licenseName: 'Creative Commons Attribution 3.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/3.0/', version: '1.1', attributionText: 'Tanzil Project', isActive: true,
});

export interface TanzilAyah { surahNumber: number; ayahNumber: number; arabicText: string; globalAyahNumber: number; }
export interface TanzilDataset { ayahs: TanzilAyah[]; rawSha256: string; datasetSha256: string; surahCount: number; }
export interface TanzilManifest { provider: string; product: string; version: string; textType: string; sourceUrl: string; licenseUrl: string; acquiredAt: string; sha256: string; expectedAyahCount: number; importerVersion: string; options: Record<string, boolean | string>; }
export interface TanzilImportTransaction {
  resolveSource(): Promise<string>;
  assertSurahParents(dataset: TanzilDataset): Promise<Map<number, number>>;
  importAyahs(dataset: TanzilDataset, sourceId: string, surahIds: Map<number, number>): Promise<{ inserted: number; unchanged: number }>;
  verifyImportedCount(sourceId: string): Promise<void>;
}
export interface TanzilImportStore { transaction<T>(work: (transaction: TanzilImportTransaction) => Promise<T>): Promise<T>; }

export function sha256(bytes: Buffer | string): string { return createHash('sha256').update(bytes).digest('hex'); }

export function parseTanzilArtifact(raw: Buffer, manifest: TanzilManifest): TanzilDataset {
  const rawSha256 = sha256(raw);
  if (!/^[a-f0-9]{64}$/u.test(manifest.sha256) || manifest.sha256 !== rawSha256) throw new Error('Tanzil source checksum mismatch');
  if (manifest.provider !== 'Tanzil Project' || manifest.product !== 'Tanzil Quran Text' || manifest.version !== '1.1' || manifest.textType !== 'Uthmani' || manifest.expectedAyahCount !== TANZIL_EXPECTED_AYAHS || manifest.importerVersion !== TANZIL_IMPORTER_VERSION) throw new Error('Tanzil manifest metadata is invalid');

  const ayahs: TanzilAyah[] = [];
  const references = new Set<string>();
  const surahs = new Set<number>();
  const nextAyah = new Map<number, number>();
  const lines = raw.toString('utf8').split(/\r?\n/u);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (line.length === 0 || line.startsWith('#')) continue;
    const firstSeparator = line.indexOf('|'); const secondSeparator = line.indexOf('|', firstSeparator + 1);
    if (firstSeparator < 1 || secondSeparator < 0) throw new Error(`Malformed Tanzil line ${index + 1}`);
    const surahToken = line.slice(0, firstSeparator); const ayahToken = line.slice(firstSeparator + 1, secondSeparator); const arabicText = line.slice(secondSeparator + 1);
    if (!/^\d{1,3}$/u.test(surahToken) || !/^\d{1,4}$/u.test(ayahToken)) throw new Error(`Malformed Tanzil reference at line ${index + 1}`);
    const surahNumber = Number(surahToken); const ayahNumber = Number(ayahToken);
    if (surahNumber < 1 || surahNumber > 114) throw new Error(`Invalid surah number at line ${index + 1}`);
    if (ayahNumber < 1) throw new Error(`Invalid ayah number at line ${index + 1}`);
    if (arabicText.trim().length === 0) throw new Error(`Empty Arabic text at line ${index + 1}`);
    const reference = `${surahNumber}:${ayahNumber}`;
    if (references.has(reference)) throw new Error(`Duplicate ayah reference ${reference}`);
    const expected = nextAyah.get(surahNumber) ?? 1;
    if (ayahNumber !== expected) throw new Error(`Missing or unordered ayah before ${reference}`);
    if (ayahs.length > 0 && surahNumber < ayahs[ayahs.length - 1].surahNumber) throw new Error(`Invalid surah ordering at line ${index + 1}`);
    references.add(reference); surahs.add(surahNumber); nextAyah.set(surahNumber, ayahNumber + 1);
    ayahs.push({ surahNumber, ayahNumber, arabicText, globalAyahNumber: ayahs.length + 1 });
  }
  if (surahs.size !== TANZIL_EXPECTED_SURAHS) throw new Error(`Expected 114 surahs, parsed ${surahs.size}`);
  if (ayahs.length !== TANZIL_EXPECTED_AYAHS) throw new Error(`Expected 6236 ayahs, parsed ${ayahs.length}`);
  const digest = createHash('sha256');
  for (const ayah of ayahs) { const payload = Buffer.from(ayah.arabicText, 'utf8'); digest.update(`${ayah.surahNumber}|${ayah.ayahNumber}|${payload.length}|`, 'utf8'); digest.update(payload); digest.update('\n', 'utf8'); }
  return { ayahs, rawSha256, datasetSha256: digest.digest('hex'), surahCount: surahs.size };
}

export class TanzilImporter {
  constructor(private readonly store: TanzilImportStore) {}
  async run(dataset: TanzilDataset, dryRun: boolean): Promise<{ inserted: number; unchanged: number }> {
    if (dryRun) return { inserted: 0, unchanged: 0 };
    return this.store.transaction(async (transaction) => {
      const sourceId = await transaction.resolveSource();
      const surahIds = await transaction.assertSurahParents(dataset);
      const result = await transaction.importAyahs(dataset, sourceId, surahIds);
      await transaction.verifyImportedCount(sourceId);
      return result;
    });
  }
}
