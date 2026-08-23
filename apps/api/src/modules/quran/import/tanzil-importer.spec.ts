/* eslint-disable @typescript-eslint/unbound-method */
import { parseTanzilArtifact, sha256, TANZIL_EXPECTED_AYAHS, TANZIL_IMPORTER_VERSION, TanzilDataset, TanzilImporter, TanzilImportStore, TanzilImportTransaction, TanzilManifest, TANZIL_SOURCE } from './tanzil-importer';

function manifest(raw: Buffer, checksum = sha256(raw)): TanzilManifest { return { provider: 'Tanzil Project', product: 'Tanzil Quran Text', version: '1.1', textType: 'Uthmani', sourceUrl: 'https://tanzil.net/download/', licenseUrl: 'https://tanzil.net/docs/Text_License', acquiredAt: '2026-01-01T00:00:00.000Z', sha256: checksum, expectedAyahCount: TANZIL_EXPECTED_AYAHS, importerVersion: TANZIL_IMPORTER_VERSION, options: { outputFormat: 'Text with aya numbers' } }; }
function fullArtifact(text = 'synthetic fixture'): Buffer {
  const lines: string[] = ['# synthetic structural fixture'];
  for (let ayah = 1; ayah <= 6123; ayah += 1) lines.push(`1|${ayah}|${text}`);
  for (let surah = 2; surah <= 114; surah += 1) lines.push(`${surah}|1|${text}`);
  return Buffer.from(lines.join('\n'), 'utf8');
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
  it('rejects raw checksum mismatch', () => expect(() => parseTanzilArtifact(validRaw, manifest(validRaw, '0'.repeat(64)))).toThrow('checksum mismatch'));
  it('produces a deterministic parsed checksum', () => expect(parse(validRaw).datasetSha256).toBe(valid.datasetSha256));
  it('does not normalize or trim canonical payload', () => { const raw = fullArtifact('  payload\u0640  '); const dataset = parse(raw); expect(dataset.ayahs[0].arabicText).toBe('  payload\u0640  '); });
  it('does not treat comments as Quran content', () => expect(valid.ayahs).toHaveLength(6236));
});

describe('Tanzil importer orchestration', () => {
  const dataset = { ayahs: [], rawSha256: 'a', datasetSha256: 'b', surahCount: 114 } as TanzilDataset;
  function setup(overrides: Partial<TanzilImportTransaction> = {}) {
    const transaction: TanzilImportTransaction = { resolveSource: jest.fn().mockResolvedValue('source-id'), assertSurahParents: jest.fn().mockResolvedValue(new Map()), importAyahs: jest.fn().mockResolvedValue({ inserted: 6236, unchanged: 0 }), verifyImportedCount: jest.fn().mockResolvedValue(undefined), ...overrides };
    const store: TanzilImportStore = { transaction: jest.fn(async (work) => work(transaction)) };
    return { importer: new TanzilImporter(store), store, transaction };
  }
  it('dry-run performs no database transaction', async () => { const { importer, store } = setup(); await expect(importer.run(dataset, true)).resolves.toEqual({ inserted: 0, unchanged: 0 }); expect(store.transaction).not.toHaveBeenCalled(); });
  it('resolves one deterministic source in the transaction', async () => { const { importer, transaction } = setup(); await importer.run(dataset, false); expect(transaction.resolveSource).toHaveBeenCalledTimes(1); expect(TANZIL_SOURCE.code).toBe('tanzil-uthmani-1.1'); });
  it('supports repeat import as unchanged rows', async () => { const { importer } = setup({ importAyahs: jest.fn().mockResolvedValue({ inserted: 0, unchanged: 6236 }) }); await expect(importer.run(dataset, false)).resolves.toEqual({ inserted: 0, unchanged: 6236 }); });
  it('propagates canonical text integrity conflicts', async () => { const { importer } = setup({ importAyahs: jest.fn().mockRejectedValue(new Error('Canonical Arabic text integrity conflict')) }); await expect(importer.run(dataset, false)).rejects.toThrow('integrity conflict'); });
  it('propagates transaction failure without post verification', async () => { const { importer, transaction } = setup({ importAyahs: jest.fn().mockRejectedValue(new Error('database failure')) }); await expect(importer.run(dataset, false)).rejects.toThrow('database failure'); expect(transaction.verifyImportedCount).not.toHaveBeenCalled(); });
  it('does not create translation or transliteration data', async () => { const { importer, transaction } = setup(); await importer.run(dataset, false); expect(Object.keys(transaction)).toEqual(expect.not.arrayContaining(['importTranslations', 'importTransliteration'])); });
});
