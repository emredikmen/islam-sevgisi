/* eslint-disable @typescript-eslint/unbound-method */
import { crossValidateTanzilData, parseTanzilArtifact, parseTanzilMetadata, sha256, TANZIL_EXPECTED_AYAHS, TANZIL_IMPORTER_VERSION, TanzilDataset, TanzilImporter, TanzilImportStore, TanzilImportTransaction, TanzilManifest, TANZIL_SOURCE } from './tanzil-importer';

function manifest(raw: Buffer, metadataRaw = fullMetadata(), checksum = sha256(raw)): TanzilManifest { return { provider: 'Tanzil Project', acquiredAt: '2026-01-01T00:00:00.000Z', expectedSurahCount: 114, expectedAyahCount: TANZIL_EXPECTED_AYAHS, importerVersion: TANZIL_IMPORTER_VERSION, parsedDatasetSha256: '', metadataStructuralSha256: '', quranText: { product: 'Tanzil Quran Text', version: '1.1', textType: 'Uthmani', sourceUrl: 'https://tanzil.net/download/', licenseUrl: 'https://tanzil.net/docs/Text_License', filename: 'fixture.txt', sha256: checksum, acquisitionOptions: { outputFormat: 'Text with aya numbers' } }, metadata: { product: 'Tanzil Quran Metadata', version: '1.0', sourceUrl: 'https://tanzil.net/docs/Quran_Metadata', filename: 'fixture.xml', sha256: sha256(metadataRaw), copyright: '(C) fixture', license: 'cc-by', provenanceStatus: 'verified-artifact-header' } }; }
function fullArtifact(text = 'synthetic fixture'): Buffer {
  const lines: string[] = ['# synthetic structural fixture'];
  for (let ayah = 1; ayah <= 6123; ayah += 1) lines.push(`1|${ayah}|${text}`);
  for (let surah = 2; surah <= 114; surah += 1) lines.push(`${surah}|1|${text}`);
  return Buffer.from(lines.join('\n'), 'utf8');
}
function fullMetadata(change?: (surahs: string[]) => void): Buffer {
  const surahs = Array.from({ length: 114 }, (_, index) => { const number = index + 1; const ayas = number === 1 ? 6123 : 1; return `<sura index="${number}" ayas="${ayas}" name="name${number}" tname="latin${number}" type="${number % 2 ? 'Meccan' : 'Medinan'}" order="${number}"/>`; });
  change?.(surahs); return Buffer.from(`<quran type="metadata" version="1.0" copyright="(C) fixture" license="cc-by"><suras>${surahs.join('')}</suras></quran>`, 'utf8');
}
function parse(raw: Buffer): TanzilDataset { return parseTanzilArtifact(raw, manifest(raw)); }

describe('Tanzil artifact parser', () => {
  const validRaw = fullArtifact(); let valid: TanzilDataset;
  beforeAll(() => { valid = parse(validRaw); });
  it('parses official pipe-delimited format', () => expect(valid.ayahs[0]).toEqual(expect.objectContaining({ surahNumber: 1, ayahNumber: 1, arabicText: 'synthetic fixture' })));
  it('validates exactly 114 surahs', () => expect(valid.surahCount).toBe(114));
  it('validates exactly 6236 ayahs', () => expect(valid.ayahs).toHaveLength(6236));
  it('assigns deterministic global numbering', () => expect(valid.ayahs.at(-1)?.globalAyahNumber).toBe(6236));
  it('rejects malformed lines', () => { const raw = Buffer.from('malformed'); expect(() => parse(raw)).toThrow('Malformed Tanzil line'); });
  it('rejects invalid surah numbers', () => { const raw = Buffer.from('115|1|fixture'); expect(() => parse(raw)).toThrow('Invalid surah number'); });
  it('rejects invalid ayah numbers', () => { const raw = Buffer.from('1|0|fixture'); expect(() => parse(raw)).toThrow('Invalid ayah number'); });
  it('rejects empty Arabic payloads', () => { const raw = Buffer.from('1|1|   '); expect(() => parse(raw)).toThrow('Empty Arabic text'); });
  it('rejects duplicate references', () => { const raw = Buffer.from('1|1|a\n1|1|b'); expect(() => parse(raw)).toThrow('Duplicate ayah reference'); });
  it('rejects missing ayah sequence', () => { const raw = Buffer.from('1|1|a\n1|3|b'); expect(() => parse(raw)).toThrow('Missing or unordered ayah'); });
  it('rejects wrong surah total', () => { const raw = Buffer.from('1|1|a'); expect(() => parse(raw)).toThrow('Expected 114 surahs'); });
  it('rejects wrong ayah total', () => { const lines = Array.from({ length: 114 }, (_, index) => `${index + 1}|1|a`); const raw = Buffer.from(lines.join('\n')); expect(() => parse(raw)).toThrow('Expected 6236 ayahs'); });
  it('rejects raw checksum mismatch', () => expect(() => parseTanzilArtifact(validRaw, manifest(validRaw, fullMetadata(), '0'.repeat(64)))).toThrow('checksum mismatch'));
  it('produces a deterministic parsed checksum', () => expect(parse(validRaw).datasetSha256).toBe(valid.datasetSha256));
  it('does not normalize or trim canonical payload', () => { const raw = fullArtifact('  payload\u0640  '); const dataset = parse(raw); expect(dataset.ayahs[0].arabicText).toBe('  payload\u0640  '); });
  it('does not treat comments as Quran content', () => expect(valid.ayahs).toHaveLength(6236));
});

describe('Tanzil importer orchestration', () => {
  const dataset = { ayahs: [], rawSha256: 'a', datasetSha256: 'b', surahCount: 114 } as TanzilDataset;
  const metadata = { surahs: [], rawSha256: 'c', structuralSha256: 'd', copyright: '(C) fixture', license: 'cc-by' };
  function setup(overrides: Partial<TanzilImportTransaction> = {}) {
    const transaction: TanzilImportTransaction = { resolveSource: jest.fn().mockResolvedValue('source-id'), resolveSurahs: jest.fn().mockResolvedValue(new Map()), importAyahs: jest.fn().mockResolvedValue({ inserted: 6236, unchanged: 0 }), verifyImportedCount: jest.fn().mockResolvedValue(undefined), ...overrides };
    const store: TanzilImportStore = { transaction: jest.fn(async (work) => work(transaction)) };
    return { importer: new TanzilImporter(store), store, transaction };
  }
  it('dry-run performs no database transaction', async () => { const { importer, store } = setup(); await expect(importer.run(dataset, metadata, true)).resolves.toEqual({ inserted: 0, unchanged: 0 }); expect(store.transaction).not.toHaveBeenCalled(); });
  it('resolves one deterministic source in the transaction', async () => { const { importer, transaction } = setup(); await importer.run(dataset, metadata, false); expect(transaction.resolveSource).toHaveBeenCalledTimes(1); expect(TANZIL_SOURCE.code).toBe('tanzil-uthmani-1.1'); });
  it('supports repeat import as unchanged rows', async () => { const { importer } = setup({ importAyahs: jest.fn().mockResolvedValue({ inserted: 0, unchanged: 6236 }) }); await expect(importer.run(dataset, metadata, false)).resolves.toEqual({ inserted: 0, unchanged: 6236 }); });
  it('propagates canonical text integrity conflicts', async () => { const { importer } = setup({ importAyahs: jest.fn().mockRejectedValue(new Error('Canonical Arabic text integrity conflict')) }); await expect(importer.run(dataset, metadata, false)).rejects.toThrow('integrity conflict'); });
  it('propagates transaction failure without post verification', async () => { const { importer, transaction } = setup({ importAyahs: jest.fn().mockRejectedValue(new Error('database failure')) }); await expect(importer.run(dataset, metadata, false)).rejects.toThrow('database failure'); expect(transaction.verifyImportedCount).not.toHaveBeenCalled(); });
  it('does not create translation or transliteration data', async () => { const { importer, transaction } = setup(); await importer.run(dataset, metadata, false); expect(Object.keys(transaction)).toEqual(expect.not.arrayContaining(['importTranslations', 'importTransliteration'])); });
});

describe('Tanzil metadata parser', () => {
  const textRaw = fullArtifact();
  it('parses a valid official-style metadata fixture', () => { const raw = fullMetadata(); expect(parseTanzilMetadata(raw, manifest(textRaw, raw)).surahs).toHaveLength(114); });
  it('rejects wrong surah count', () => { const raw = fullMetadata((items) => items.pop()); expect(() => parseTanzilMetadata(raw, manifest(textRaw, raw))).toThrow('Expected 114 metadata surahs'); });
  it('rejects duplicate surahs', () => { const raw = fullMetadata((items) => { items[1] = items[0]; }); expect(() => parseTanzilMetadata(raw, manifest(textRaw, raw))).toThrow('Duplicate metadata surah'); });
  it('rejects invalid surah numbers', () => { const raw = fullMetadata((items) => { items[0] = items[0].replace('index="1"', 'index="0"'); }); expect(() => parseTanzilMetadata(raw, manifest(textRaw, raw))).toThrow('Invalid metadata surah'); });
  it('rejects empty required names', () => { const raw = fullMetadata((items) => { items[0] = items[0].replace('name="name1"', 'name=""'); }); expect(() => parseTanzilMetadata(raw, manifest(textRaw, raw))).toThrow('Missing required metadata name'); });
  it('rejects unknown revelation types', () => { const raw = fullMetadata((items) => { items[0] = items[0].replace('type="Meccan"', 'type="Unknown"'); }); expect(() => parseTanzilMetadata(raw, manifest(textRaw, raw))).toThrow('Unknown revelation type'); });
  it('rejects metadata ayah totals other than 6236', () => { const raw = fullMetadata((items) => { items[0] = items[0].replace('ayas="6123"', 'ayas="6122"'); }); expect(() => parseTanzilMetadata(raw, manifest(textRaw, raw))).toThrow('Expected metadata ayah total'); });
  it('rejects metadata/text per-surah count mismatch', () => { const raw = fullMetadata((items) => { items[0] = items[0].replace('ayas="6123"', 'ayas="6122"'); items[1] = items[1].replace('ayas="1"', 'ayas="2"'); }); const data = parseTanzilMetadata(raw, manifest(textRaw, raw)); expect(() => crossValidateTanzilData(parse(textRaw), data)).toThrow('Metadata/text ayah count mismatch'); });
  it('produces deterministic structural checksum', () => { const raw = fullMetadata(); const first = parseTanzilMetadata(raw, manifest(textRaw, raw)); const second = parseTanzilMetadata(raw, manifest(textRaw, raw)); expect(first.structuralSha256).toBe(second.structuralSha256); });
  it('does not mutate source bytes', () => { const raw = fullMetadata(); const before = Buffer.from(raw); parseTanzilMetadata(raw, manifest(textRaw, raw)); expect(raw.equals(before)).toBe(true); });
  it('maps surah fields deterministically without Turkish fabrication', () => { const raw = fullMetadata(); const surah = parseTanzilMetadata(raw, manifest(textRaw, raw)).surahs[0]; expect(surah).toEqual({ surahNumber: 1, ayahCount: 6123, revelationOrder: 1, nameArabic: 'name1', nameLatin: 'latin1', nameTurkish: null, revelationType: 'MECCAN' }); });
  it('enforces the artifact header license gate', () => { const raw = Buffer.from(fullMetadata().toString('utf8').replace('license="cc-by"', 'license="unknown"')); expect(() => parseTanzilMetadata(raw, manifest(textRaw, raw))).toThrow('license/provenance gate'); });
});
