import { createHash } from 'node:crypto';

export const TRANSLATION_IMPORTER_VERSION = '1';
export const TRANSLATION_EXPECTED_SURAHS = 114;
export const TRANSLATION_EXPECTED_AYAHS = 6236;
export const QURAN_SURAH_AYAH_COUNTS = [7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98, 135, 112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85, 54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13, 14, 11, 11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42, 29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6] as const;

export type TranslationLicenseStatus = 'UNVERIFIED' | 'VERIFIED';
export interface TranslationLicenseEvidence {
  sourceCode: string;
  status: TranslationLicenseStatus;
  basis: string | null;
  verifiedAt: string | null;
  redistributionAllowed: boolean | null;
  commercialUseAllowed: boolean | null;
  digitalPublicationAllowed: boolean | null;
  attributionRequired: boolean | null;
  licenseName: string | null;
  licenseUrl: string | null;
  attributionText: string | null;
  notes: string | null;
}
export interface TranslationSourceDefinition {
  code: string;
  name: string;
  translator: string | null;
  languageCode: string;
  publisher: string | null;
  sourceUrl: string | null;
  version: string | null;
  isDefault: boolean;
}
export interface TranslationImportManifest {
  provider: string;
  usageScope?: 'COMMERCIAL' | 'NON_COMMERCIAL';
  source: TranslationSourceDefinition;
  license: TranslationLicenseEvidence;
  artifact: { filename: string; sha256: string | null; format?: 'normalized-json' | 'tanzil-txt-2'; samples?: Array<{ surahNumber: number; ayahNumber: number; textSha256: string }> };
  expectedSurahCount: number;
  expectedAyahCount: number;
  parsedDatasetSha256: string | null;
  importerVersion: string;
}
export interface TranslationRecord { surahNumber: number; ayahNumber: number; text: string; }
export interface TranslationDataset { records: TranslationRecord[]; rawSha256: string; parsedDatasetSha256: string; surahCount: number; }
export interface VerifiedTranslationSource extends TranslationSourceDefinition {
  licenseName: string;
  licenseUrl: string;
  attributionText: string;
}
export interface TranslationImportTransaction {
  resolveSource(source: VerifiedTranslationSource): Promise<string>;
  resolveAyahs(records: TranslationRecord[]): Promise<Map<string, string>>;
  importTranslations(records: TranslationRecord[], sourceId: string, ayahIds: Map<string, string>): Promise<{ inserted: number; unchanged: number }>;
  verifyImportedCount(sourceId: string, expected: number): Promise<void>;
  verifyDefaultRule(source: VerifiedTranslationSource, sourceId: string): Promise<void>;
}
export interface TranslationImportStore {
  validateMappings(records: TranslationRecord[]): Promise<void>;
  transaction<T>(work: (transaction: TranslationImportTransaction) => Promise<T>): Promise<T>;
}

export function sha256Translation(value: Buffer | string): string { return createHash('sha256').update(value).digest('hex'); }

export function assertVerifiedLicense(manifest: TranslationImportManifest, evidence?: TranslationLicenseEvidence): VerifiedTranslationSource {
  if (!evidence) throw new Error('Translation import blocked: verified license evidence is missing');
  if (evidence.sourceCode !== manifest.source.code || manifest.license.sourceCode !== manifest.source.code) throw new Error('Translation import blocked: license evidence source mismatch');
  if (evidence.status !== 'VERIFIED' || manifest.license.status !== 'VERIFIED') throw new Error('Translation import blocked: license status is not VERIFIED');
  if (evidence.redistributionAllowed !== true) throw new Error('Translation import blocked: redistribution permission is not verified');
  if (evidence.digitalPublicationAllowed !== true) throw new Error('Translation import blocked: digital publication permission is not verified');
  if ((manifest.usageScope ?? 'COMMERCIAL') === 'COMMERCIAL' && evidence.commercialUseAllowed !== true) throw new Error('Translation import blocked: commercial use permission is not verified');
  if (manifest.license.redistributionAllowed !== evidence.redistributionAllowed || manifest.license.digitalPublicationAllowed !== evidence.digitalPublicationAllowed || manifest.license.commercialUseAllowed !== evidence.commercialUseAllowed) throw new Error('Translation import blocked: manifest and evidence permissions conflict');
  const required = [evidence.basis, evidence.verifiedAt, evidence.licenseName, evidence.licenseUrl, evidence.attributionText];
  if (required.some((value) => typeof value !== 'string' || value.trim().length === 0)) throw new Error('Translation import blocked: required license evidence fields are missing');
  if (manifest.license.licenseName !== evidence.licenseName || manifest.license.licenseUrl !== evidence.licenseUrl || manifest.license.attributionText !== evidence.attributionText) throw new Error('Translation import blocked: manifest and evidence conflict');
  const sourceFields = [manifest.provider, manifest.source.code, manifest.source.name, manifest.source.languageCode, manifest.source.publisher, manifest.source.sourceUrl, manifest.source.version];
  if (sourceFields.some((value) => typeof value !== 'string' || value.trim().length === 0)) throw new Error('Translation import blocked: required source metadata is missing');
  return { ...manifest.source, licenseName: evidence.licenseName!, licenseUrl: evidence.licenseUrl!, attributionText: evidence.attributionText! };
}

export function parseTranslationArtifact(raw: Buffer, manifest: TranslationImportManifest, expectedAyahCount = TRANSLATION_EXPECTED_AYAHS, expectedSurahCount = TRANSLATION_EXPECTED_SURAHS): TranslationDataset {
  if (manifest.importerVersion !== TRANSLATION_IMPORTER_VERSION || manifest.expectedSurahCount !== expectedSurahCount || manifest.expectedAyahCount !== expectedAyahCount) throw new Error('Translation manifest structure is invalid');
  const rawSha256 = sha256Translation(raw);
  if (!/^[a-f0-9]{64}$/u.test(manifest.artifact.sha256 ?? '') || manifest.artifact.sha256 !== rawSha256) throw new Error('Translation artifact checksum mismatch: source artifact changed / verification required');
  if (manifest.artifact.format === 'tanzil-txt-2') return parseTanzilTranslationArtifact(raw, manifest, rawSha256, expectedAyahCount, expectedSurahCount);
  let parsed: unknown;
  try { parsed = JSON.parse(stripUtf8Bom(raw.toString('utf8'))); } catch { throw new Error('Translation artifact must be valid JSON'); }
  if (!Array.isArray(parsed)) throw new Error('Translation artifact must contain a record array');
  const records: TranslationRecord[] = []; const references = new Set<string>(); const surahs = new Set<number>();
  for (const item of parsed) {
    if (!item || typeof item !== 'object') throw new Error('Translation record is invalid');
    const record = item as Record<string, unknown>; const surahNumber = record.surahNumber; const ayahNumber = record.ayahNumber; const text = record.text;
    if (typeof surahNumber !== 'number' || !Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) throw new Error('Translation record has invalid surah number');
    if (typeof ayahNumber !== 'number' || !Number.isInteger(ayahNumber) || ayahNumber < 1) throw new Error('Translation record has invalid ayah number');
    if (typeof text !== 'string' || text.trim().length === 0) throw new Error('Translation record has empty text');
    const reference = `${surahNumber}:${ayahNumber}`; if (references.has(reference)) throw new Error(`Duplicate translation reference ${reference}`);
    references.add(reference); surahs.add(surahNumber); records.push({ surahNumber, ayahNumber, text });
  }
  if (records.length !== expectedAyahCount) throw new Error(`Expected ${expectedAyahCount} translations, parsed ${records.length}`);
  if (surahs.size !== expectedSurahCount) throw new Error(`Expected ${expectedSurahCount} surahs, parsed ${surahs.size}`);
  records.sort((a, b) => a.surahNumber - b.surahNumber || a.ayahNumber - b.ayahNumber);
  const digest = createHash('sha256');
  for (const record of records) { const payload = Buffer.from(record.text, 'utf8'); digest.update(`${record.surahNumber}|${record.ayahNumber}|${payload.length}|`, 'utf8'); digest.update(payload); digest.update('\n', 'utf8'); }
  const parsedDatasetSha256 = digest.digest('hex');
  if (manifest.parsedDatasetSha256 && manifest.parsedDatasetSha256 !== parsedDatasetSha256) throw new Error('Parsed translation dataset checksum mismatch');
  return { records, rawSha256, parsedDatasetSha256, surahCount: surahs.size };
}

function parseTanzilTranslationArtifact(raw: Buffer, manifest: TranslationImportManifest, rawSha256: string, expectedAyahCount: number, expectedSurahCount: number): TranslationDataset {
  const lines = stripUtf8Bom(raw.toString('utf8')).replace(/\r\n?/gu, '\n').split('\n');
  const records: TranslationRecord[] = [];
  const references = new Set<string>();
  for (const line of lines) {
    if (line.length === 0 || line.startsWith('#')) continue;
    const match = /^(\d+)\|(\d+)\|(.*)$/u.exec(line);
    if (!match) throw new Error('Tanzil translation artifact contains an invalid line');
    const surahNumber = Number(match[1]); const ayahNumber = Number(match[2]); const reference = `${surahNumber}:${ayahNumber}`;
    if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > expectedSurahCount) throw new Error(`Translation record has invalid surah number at ${reference}`);
    if (!Number.isInteger(ayahNumber) || ayahNumber < 1 || ayahNumber > (QURAN_SURAH_AYAH_COUNTS[surahNumber - 1] ?? 0)) throw new Error(`Translation record has invalid ayah number at ${reference}`);
    if (references.has(reference)) throw new Error(`Duplicate translation reference ${reference}`);
    references.add(reference); records.push({ surahNumber, ayahNumber, text: match[3] });
  }
  validateCanonicalOrder(records, expectedAyahCount, expectedSurahCount);
  for (const sample of manifest.artifact.samples ?? []) {
    const record = records.find((item) => item.surahNumber === sample.surahNumber && item.ayahNumber === sample.ayahNumber);
    if (!record || sha256Translation(record.text) !== sample.textSha256) throw new Error(`Translation sample drift at ${sample.surahNumber}:${sample.ayahNumber}`);
  }
  const parsedDatasetSha256 = parsedTranslationChecksum(records);
  if (manifest.parsedDatasetSha256 && manifest.parsedDatasetSha256 !== parsedDatasetSha256) throw new Error('Parsed translation dataset checksum mismatch: source artifact changed / verification required');
  return { records, rawSha256, parsedDatasetSha256, surahCount: new Set(records.map((record) => record.surahNumber)).size };
}

function validateCanonicalOrder(records: TranslationRecord[], expectedAyahCount: number, expectedSurahCount: number): void {
  if (records.length !== expectedAyahCount) throw new Error(`Expected ${expectedAyahCount} translations, parsed ${records.length}`);
  if (expectedSurahCount !== QURAN_SURAH_AYAH_COUNTS.length) throw new Error('Canonical surah count configuration mismatch');
  let index = 0;
  for (let surahNumber = 1; surahNumber <= expectedSurahCount; surahNumber += 1) {
    const count = QURAN_SURAH_AYAH_COUNTS[surahNumber - 1];
    for (let ayahNumber = 1; ayahNumber <= count; ayahNumber += 1) {
      const record = records[index];
      if (!record || record.surahNumber !== surahNumber || record.ayahNumber !== ayahNumber) throw new Error(`Translation ordering/missing reference mismatch at ${surahNumber}:${ayahNumber}`);
      if (record.text.trim().length === 0) throw new Error(`Translation record has empty text at ${surahNumber}:${ayahNumber}`);
      index += 1;
    }
  }
}

function stripUtf8Bom(value: string): string { return value.charCodeAt(0) === 0xfeff ? value.slice(1) : value; }

function parsedTranslationChecksum(records: TranslationRecord[]): string {
  const digest = createHash('sha256');
  for (const record of records) { const payload = Buffer.from(record.text, 'utf8'); digest.update(`${record.surahNumber}|${record.ayahNumber}|${payload.length}|`, 'utf8'); digest.update(payload); digest.update('\n', 'utf8'); }
  return digest.digest('hex');
}

export class TranslationImporter {
  constructor(private readonly store: TranslationImportStore) {}
  async run(dataset: TranslationDataset, manifest: TranslationImportManifest, evidence: TranslationLicenseEvidence | undefined, dryRun: boolean) {
    const source = assertVerifiedLicense(manifest, evidence);
    await this.store.validateMappings(dataset.records);
    if (dryRun) return { inserted: 0, unchanged: 0 };
    return this.store.transaction(async (transaction) => {
      const sourceId = await transaction.resolveSource(source);
      const ayahIds = await transaction.resolveAyahs(dataset.records);
      const result = await transaction.importTranslations(dataset.records, sourceId, ayahIds);
      await transaction.verifyImportedCount(sourceId, dataset.records.length);
      await transaction.verifyDefaultRule(source, sourceId);
      return result;
    });
  }
}
