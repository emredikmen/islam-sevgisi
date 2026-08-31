import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { assertVerifiedLicense, parseTranslationArtifact, QURAN_SURAH_AYAH_COUNTS, sha256Translation, TranslationDataset, TranslationImporter, TranslationImportManifest, TranslationImportStore, TranslationImportTransaction, TranslationLicenseEvidence, TranslationRecord } from './translation-importer';

const records: TranslationRecord[] = [
  { surahNumber: 1, ayahNumber: 1, text: '  Kaynak metin korunur.  ' },
  { surahNumber: 2, ayahNumber: 1, text: 'İkinci meal' },
];

describe('translation license gate', () => {
  it('blocks missing evidence', () => expect(() => assertVerifiedLicense(manifest(), undefined)).toThrow('evidence is missing'));
  it('blocks UNVERIFIED evidence', () => expect(() => assertVerifiedLicense(manifest(), evidence({ status: 'UNVERIFIED' }))).toThrow('not VERIFIED'));
  it.each([
    ['redistributionAllowed', 'redistribution'],
    ['digitalPublicationAllowed', 'digital publication'],
    ['commercialUseAllowed', 'commercial use'],
  ] as const)('blocks when %s is false', (field, message) => expect(() => assertVerifiedLicense(manifest(), evidence({ [field]: false }))).toThrow(message));
  it.each(['basis', 'verifiedAt', 'licenseName', 'licenseUrl', 'attributionText'] as const)('blocks missing %s', (field) => expect(() => assertVerifiedLicense(manifest(), evidence({ [field]: null }))).toThrow('fields are missing'));
  it('continues with fully verified synthetic evidence', () => expect(assertVerifiedLicense(manifest(), evidence())).toMatchObject({ code: 'synthetic', licenseName: 'Synthetic license' }));
  it('permits verified non-commercial terms only for an explicitly non-commercial import', () => { const value = manifest(); value.usageScope = 'NON_COMMERCIAL'; value.license.commercialUseAllowed = false; expect(assertVerifiedLicense(value, evidence({ commercialUseAllowed: false }))).toMatchObject({ code: 'synthetic' }); });
  it('requires both evidence and manifest to be verified', () => { const value = manifest(); value.license.status = 'UNVERIFIED'; expect(() => assertVerifiedLicense(value, evidence())).toThrow('not VERIFIED'); });
  it('rejects conflicting manifest permission flags', () => { const value = manifest(); value.license.redistributionAllowed = false; expect(() => assertVerifiedLicense(value, evidence())).toThrow('permissions conflict'); });
  it('rejects a verified import without a deterministic source version', () => { const value = manifest(); value.source.version = null; expect(() => assertVerifiedLicense(value, evidence())).toThrow('source metadata'); });
  it('has no license bypass command', () => {
    const scripts = JSON.parse(readFileSync(resolve(__dirname, '../../../../../..', 'package.json'), 'utf8')) as { scripts: Record<string, string> };
    expect(`${scripts.scripts['quran:translation:validate']} ${scripts.scripts['quran:translation:import']}`).not.toMatch(/force|skip-license|ignore-permission/iu);
  });
});

describe('translation artifact validation', () => {
  it('parses normalized records and preserves the exact payload', () => {
    const raw = artifact(records); const result = parseTranslationArtifact(raw, manifestFor(raw), 2, 2);
    expect(result.records[0].text).toBe('  Kaynak metin korunur.  ');
  });
  it('produces a deterministic parsed checksum', () => {
    const raw = artifact(records); const first = parseTranslationArtifact(raw, manifestFor(raw), 2, 2); const second = parseTranslationArtifact(Buffer.from(raw), manifestFor(raw), 2, 2);
    expect(first.parsedDatasetSha256).toBe(second.parsedDatasetSha256);
  });
  it('rejects a raw checksum mismatch', () => expect(() => parseTranslationArtifact(artifact(records), manifest(), 2, 2)).toThrow('checksum mismatch'));
  it('rejects duplicate references', () => rejects([...records, records[0]], 3, 2, 'Duplicate'));
  it('rejects invalid surahs', () => rejects([{ ...records[0], surahNumber: 0 }, records[1]], 2, 2, 'surah'));
  it('rejects invalid ayahs', () => rejects([{ ...records[0], ayahNumber: 0 }, records[1]], 2, 2, 'ayah'));
  it('rejects empty translations', () => rejects([{ ...records[0], text: '  ' }, records[1]], 2, 2, 'empty'));
  it('rejects a wrong record total', () => rejects(records, 3, 2, 'Expected 3'));
  it('rejects a missing surah partition', () => rejects([{ ...records[0] }, { ...records[0], ayahNumber: 2 }], 2, 2, 'Expected 2 surahs'));
  it('does not mutate the artifact buffer', () => { const raw = artifact(records); const before = Buffer.from(raw); parseTranslationArtifact(raw, manifestFor(raw), 2, 2); expect(raw).toEqual(before); });
  it('keeps source metadata deterministic', () => expect(manifest().source).toEqual(manifest().source));
  it('parses official Tanzil txt-2 numbering, UTF-8 and canonical 114-surah ordering', () => {
    const raw = tanzilArtifact(); const result = parseTranslationArtifact(raw, tanzilManifest(raw));
    expect(result).toMatchObject({ surahCount: 114 }); expect(result.records).toHaveLength(6236); expect(result.records[0]).toEqual({ surahNumber: 1, ayahNumber: 1, text: 'Türkçe kaynak 1:1' }); expect(result.records.at(-1)).toEqual({ surahNumber: 114, ayahNumber: 6, text: 'Türkçe kaynak 114:6' });
  });
  it('rejects a missing, extra, duplicated or reordered Tanzil reference', () => {
    const variants = [
      tanzilArtifact().toString('utf8').replace(/^1\|2\|.*\r?\n/mu, ''),
      `${tanzilArtifact().toString('utf8')}115|1|extra\n`,
      tanzilArtifact().toString('utf8').replace(/^1\|2\|.*$/mu, '1|1|duplicate'),
      tanzilArtifact().toString('utf8').replace(/^1\|2\|.*$/mu, '1|3|out of order'),
    ];
    for (const value of variants) { const raw = Buffer.from(value, 'utf8'); expect(() => parseTranslationArtifact(raw, tanzilManifest(raw))).toThrow(); }
  });
  it('rejects empty Tanzil text and pinned parsed checksum drift', () => {
    const empty = Buffer.from(tanzilArtifact().toString('utf8').replace(/^1\|1\|.*$/mu, '1|1|   '), 'utf8'); expect(() => parseTranslationArtifact(empty, tanzilManifest(empty))).toThrow('empty');
    const raw = tanzilArtifact(); const value = tanzilManifest(raw); value.parsedDatasetSha256 = 'f'.repeat(64); expect(() => parseTranslationArtifact(raw, value)).toThrow('source artifact changed');
  });
});

describe('TranslationImporter', () => {
  it('enforces the license gate before dry-run mapping', async () => {
    const { importer, store } = setup(); await expect(importer.run(dataset(), manifest(), undefined, true)).rejects.toThrow('evidence is missing'); expect(store.validateMappings.mock.calls).toHaveLength(0);
  });
  it('dry-run validates DB mappings without a transaction or write', async () => {
    const { importer, store } = setup(); await expect(importer.run(dataset(), manifest(), evidence(), true)).resolves.toEqual({ inserted: 0, unchanged: 0 }); expect(store.validateMappings.mock.calls).toHaveLength(1); expect(store.transaction.mock.calls).toHaveLength(0);
  });
  it('imports in one transaction and verifies the resulting count/default rule', async () => {
    const { importer, transaction } = setup(); await expect(importer.run(dataset(), manifest(), evidence(), false)).resolves.toEqual({ inserted: 2, unchanged: 0 }); expect(transaction.resolveSource.mock.calls).toHaveLength(1); expect(transaction.resolveAyahs.mock.calls).toHaveLength(1); expect(transaction.importTranslations.mock.calls).toHaveLength(1); expect(transaction.verifyImportedCount.mock.calls).toEqual([['source-id', 2]]); expect(transaction.verifyDefaultRule.mock.calls).toHaveLength(1);
  });
  it('supports an idempotent repeat with unchanged rows', async () => {
    const setup_ = setup({ inserted: 0, unchanged: 2 }); await expect(setup_.importer.run(dataset(), manifest(), evidence(), false)).resolves.toEqual({ inserted: 0, unchanged: 2 });
  });
  it('propagates an integrity conflict so the store transaction rolls back', async () => {
    const setup_ = setup(); setup_.transaction.importTranslations.mockRejectedValue(new Error('Translation integrity conflict at 1:1')); await expect(setup_.importer.run(dataset(), manifest(), evidence(), false)).rejects.toThrow('integrity conflict');
  });
  it('passes only normalized translation records and never Arabic/transliteration fields', async () => {
    const setup_ = setup(); await setup_.importer.run(dataset(), manifest(), evidence(), false); const passed = setup_.transaction.importTranslations.mock.calls[0][0]; expect(passed[0]).toEqual({ surahNumber: 1, ayahNumber: 1, text: '  Kaynak metin korunur.  ' }); expect(passed[0]).not.toHaveProperty('arabicText'); expect(passed[0]).not.toHaveProperty('transliteration');
  });
});

function evidence(overrides: Partial<TranslationLicenseEvidence> = {}): TranslationLicenseEvidence { return { sourceCode: 'synthetic', status: 'VERIFIED', basis: 'Reviewed permission', verifiedAt: '2026-01-01T00:00:00.000Z', redistributionAllowed: true, commercialUseAllowed: true, digitalPublicationAllowed: true, attributionRequired: true, licenseName: 'Synthetic license', licenseUrl: 'https://example.test/license', attributionText: 'Synthetic source', notes: null, ...overrides }; }
function manifest(): TranslationImportManifest { return { provider: 'Synthetic', source: { code: 'synthetic', name: 'Synthetic translation', translator: 'Translator', languageCode: 'tr', publisher: 'Publisher', sourceUrl: 'https://example.test/source', version: '1', isDefault: true }, license: evidence(), artifact: { filename: 'fixture.json', sha256: '0'.repeat(64) }, expectedSurahCount: 2, expectedAyahCount: 2, parsedDatasetSha256: null, importerVersion: '1' }; }
function artifact(value: TranslationRecord[]): Buffer { return Buffer.from(JSON.stringify(value), 'utf8'); }
function manifestFor(raw: Buffer): TranslationImportManifest { const value = manifest(); value.artifact.sha256 = sha256Translation(raw); return value; }
function tanzilArtifact(): Buffer { const lines = ['\ufeff# Tanzil fixture']; QURAN_SURAH_AYAH_COUNTS.forEach((count, index) => { for (let ayah = 1; ayah <= count; ayah += 1) lines.push(`${index + 1}|${ayah}|Türkçe kaynak ${index + 1}:${ayah}`); }); return Buffer.from(`${lines.join('\r\n')}\r\n`, 'utf8'); }
function tanzilManifest(raw: Buffer): TranslationImportManifest { const value = manifestFor(raw); value.provider = 'Tanzil Project'; value.artifact.format = 'tanzil-txt-2'; value.expectedSurahCount = 114; value.expectedAyahCount = 6236; return value; }
function rejects(value: TranslationRecord[], count: number, surahs: number, message: string): void { const raw = artifact(value); const valueManifest = manifestFor(raw); valueManifest.expectedAyahCount = count; valueManifest.expectedSurahCount = surahs; expect(() => parseTranslationArtifact(raw, valueManifest, count, surahs)).toThrow(message); }
function dataset(): TranslationDataset { return { records, rawSha256: 'a'.repeat(64), parsedDatasetSha256: 'b'.repeat(64), surahCount: 2 }; }
function setup(result = { inserted: 2, unchanged: 0 }) {
  const transaction = { resolveSource: jest.fn().mockResolvedValue('source-id'), resolveAyahs: jest.fn().mockResolvedValue(new Map([['1:1', 'ayah-1'], ['2:1', 'ayah-2']])), importTranslations: jest.fn().mockResolvedValue(result), verifyImportedCount: jest.fn().mockResolvedValue(undefined), verifyDefaultRule: jest.fn().mockResolvedValue(undefined) } as jest.Mocked<TranslationImportTransaction>;
  const runTransaction = async <T>(work: (value: TranslationImportTransaction) => Promise<T>): Promise<T> => work(transaction);
  const store = { validateMappings: jest.fn().mockResolvedValue(undefined), transaction: jest.fn(runTransaction) } as unknown as jest.Mocked<TranslationImportStore>;
  return { importer: new TranslationImporter(store), store, transaction };
}
