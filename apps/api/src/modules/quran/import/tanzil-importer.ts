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
export interface TanzilManifest {
  provider: string; acquiredAt: string; importerVersion: string; expectedSurahCount: number; expectedAyahCount: number;
  parsedDatasetSha256: string; metadataStructuralSha256: string;
  quranText: { product: string; version: string; textType: string; acquisitionOptions: Record<string, boolean | string>; sourceUrl: string; licenseUrl: string; filename: string; sha256: string };
  metadata: { product: string; version: string; sourceUrl: string; filename: string; sha256: string; copyright: string; license: string; provenanceStatus: string };
}
export interface TanzilImportTransaction {
  resolveSource(): Promise<string>;
  resolveSurahs(surahs: TanzilSurah[]): Promise<Map<number, number>>;
  importAyahs(dataset: TanzilDataset, sourceId: string, surahIds: Map<number, number>): Promise<{ inserted: number; unchanged: number }>;
  verifyImportedCount(sourceId: string): Promise<void>;
}
export interface TanzilImportStore { transaction<T>(work: (transaction: TanzilImportTransaction) => Promise<T>): Promise<T>; }

export function sha256(bytes: Buffer | string): string { return createHash('sha256').update(bytes).digest('hex'); }

export interface TanzilSurah { surahNumber: number; ayahCount: number; revelationOrder: number; nameArabic: string; nameLatin: string; nameTurkish: null; revelationType: 'MECCAN' | 'MEDINAN'; }
export interface TanzilMetadata { surahs: TanzilSurah[]; rawSha256: string; structuralSha256: string; copyright: string; license: string; }
export interface TanzilMetadataProvenance { type: string; version: string; copyright: string; license: string; }

export function parseTanzilArtifact(raw: Buffer, manifest: TanzilManifest): TanzilDataset {
  const rawSha256 = sha256(raw);
  if (!/^[a-f0-9]{64}$/u.test(manifest.quranText.sha256) || manifest.quranText.sha256 !== rawSha256) throw new Error('Tanzil source checksum mismatch');
  if (manifest.provider !== 'Tanzil Project' || manifest.quranText.product !== 'Tanzil Quran Text' || manifest.quranText.version !== '1.1' || manifest.quranText.textType !== 'Uthmani' || manifest.expectedSurahCount !== TANZIL_EXPECTED_SURAHS || manifest.expectedAyahCount !== TANZIL_EXPECTED_AYAHS || manifest.importerVersion !== TANZIL_IMPORTER_VERSION) throw new Error('Tanzil manifest metadata is invalid');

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
  const datasetSha256 = digest.digest('hex');
  if (manifest.parsedDatasetSha256 && manifest.parsedDatasetSha256 !== datasetSha256) throw new Error('Parsed Quran dataset checksum mismatch');
  return { ayahs, rawSha256, datasetSha256, surahCount: surahs.size };
}

function decodeXml(value: string): string {
  return value.replace(/&#x([0-9a-f]+);|&#([0-9]+);|&(amp|lt|gt|quot|apos);/giu, (_match, hex: string | undefined, decimal: string | undefined, named: string | undefined) => {
    if (hex) return String.fromCodePoint(Number.parseInt(hex, 16)); if (decimal) return String.fromCodePoint(Number.parseInt(decimal, 10));
    return ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" } as Record<string, string>)[(named ?? '').toLowerCase()];
  });
}
function attributes(fragment: string): Map<string, string> {
  const result = new Map<string, string>(); const pattern = /([A-Za-z][\w.-]*)\s*=\s*"([^"]*)"/gu; let match: RegExpExecArray | null;
  while ((match = pattern.exec(fragment)) !== null) result.set(match[1], decodeXml(match[2])); return result;
}
export function inspectTanzilMetadataProvenance(raw: Buffer): TanzilMetadataProvenance {
  const xml = raw.toString('utf8'); if (/<!DOCTYPE|<!ENTITY/iu.test(xml)) throw new Error('Tanzil metadata must not contain DTD or entity declarations');
  const rootMatch = /<quran\s+([^>]+)>/u.exec(xml); if (!rootMatch) throw new Error('Tanzil metadata root is invalid'); const root = attributes(rootMatch[1]);
  return { type: root.get('type') ?? '', version: root.get('version') ?? '', copyright: root.get('copyright') ?? '', license: root.get('license') ?? '' };
}
export function parseTanzilMetadata(raw: Buffer, manifest: TanzilManifest): TanzilMetadata {
  const rawSha256 = sha256(raw); if (manifest.metadata.sha256 !== rawSha256) throw new Error('Tanzil metadata checksum mismatch');
  const xml = raw.toString('utf8'); const provenance = inspectTanzilMetadataProvenance(raw);
  if (provenance.type !== 'metadata' || provenance.version !== '1.0') throw new Error('Tanzil metadata identity is invalid');
  const { copyright, license } = provenance;
  if (!copyright || license.toLowerCase() !== 'cc-by' || manifest.metadata.provenanceStatus !== 'verified-artifact-header') throw new Error('Tanzil metadata license/provenance gate failed');
  if (manifest.metadata.version !== '1.0' || manifest.metadata.license !== license || manifest.metadata.copyright !== copyright) throw new Error('Tanzil metadata manifest conflicts with artifact header');
  const surahs: TanzilSurah[] = []; const seen = new Set<number>(); const orders = new Set<number>(); const suraPattern = /<sura\s+([^>]*?)\s*\/>/gu; let match: RegExpExecArray | null;
  while ((match = suraPattern.exec(xml)) !== null) {
    const item = attributes(match[1]); const surahNumber = Number(item.get('index')); const ayahCount = Number(item.get('ayas')); const revelationOrder = Number(item.get('order'));
    if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) throw new Error('Invalid metadata surah number');
    if (seen.has(surahNumber)) throw new Error(`Duplicate metadata surah ${surahNumber}`); if (!Number.isInteger(ayahCount) || ayahCount < 1) throw new Error(`Invalid metadata ayah count for surah ${surahNumber}`);
    if (!Number.isInteger(revelationOrder) || revelationOrder < 1 || revelationOrder > 114 || orders.has(revelationOrder)) throw new Error(`Invalid metadata revelation order for surah ${surahNumber}`);
    const nameArabic = item.get('name') ?? ''; const nameLatin = item.get('tname') ?? ''; if (!nameArabic.trim() || !nameLatin.trim()) throw new Error(`Missing required metadata name for surah ${surahNumber}`);
    const type = item.get('type'); const revelationType = type === 'Meccan' ? 'MECCAN' : type === 'Medinan' ? 'MEDINAN' : null; if (!revelationType) throw new Error(`Unknown revelation type for surah ${surahNumber}`);
    seen.add(surahNumber); orders.add(revelationOrder); surahs.push({ surahNumber, ayahCount, revelationOrder, nameArabic, nameLatin, nameTurkish: null, revelationType });
  }
  if (surahs.length !== TANZIL_EXPECTED_SURAHS) throw new Error(`Expected 114 metadata surahs, parsed ${surahs.length}`); surahs.sort((a, b) => a.surahNumber - b.surahNumber);
  const total = surahs.reduce((sum, surah) => sum + surah.ayahCount, 0); if (total !== TANZIL_EXPECTED_AYAHS) throw new Error(`Expected metadata ayah total 6236, parsed ${total}`);
  const digest = createHash('sha256'); for (const surah of surahs) digest.update(`${surah.surahNumber}|${surah.ayahCount}|${surah.nameArabic}|${surah.nameLatin}|${surah.revelationType}|${surah.revelationOrder}\n`, 'utf8');
  const structuralSha256 = digest.digest('hex'); if (manifest.metadataStructuralSha256 && manifest.metadataStructuralSha256 !== structuralSha256) throw new Error('Tanzil metadata structural checksum mismatch');
  return { surahs, rawSha256, structuralSha256, copyright, license };
}

export function crossValidateTanzilData(dataset: TanzilDataset, metadata: TanzilMetadata): void {
  const counts = new Map<number, number>(); for (const ayah of dataset.ayahs) counts.set(ayah.surahNumber, (counts.get(ayah.surahNumber) ?? 0) + 1);
  const mismatch = metadata.surahs.find((surah) => counts.get(surah.surahNumber) !== surah.ayahCount); if (mismatch) throw new Error(`Metadata/text ayah count mismatch for surah ${mismatch.surahNumber}`);
}

export class TanzilImporter {
  constructor(private readonly store: TanzilImportStore) {}
  async run(dataset: TanzilDataset, metadata: TanzilMetadata, dryRun: boolean): Promise<{ inserted: number; unchanged: number }> {
    if (dryRun) return { inserted: 0, unchanged: 0 };
    return this.store.transaction(async (transaction) => {
      const sourceId = await transaction.resolveSource();
      const surahIds = await transaction.resolveSurahs(metadata.surahs);
      const result = await transaction.importAyahs(dataset, sourceId, surahIds);
      await transaction.verifyImportedCount(sourceId);
      return result;
    });
  }
}
