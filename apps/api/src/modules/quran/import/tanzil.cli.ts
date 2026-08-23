import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DataSource } from 'typeorm';
import { crossValidateTanzilData, inspectTanzilMetadataProvenance, parseTanzilArtifact, parseTanzilMetadata, sha256, TANZIL_EXPECTED_AYAHS, TANZIL_EXPECTED_SURAHS, TANZIL_IMPORTER_VERSION, TanzilImporter, TanzilManifest } from './tanzil-importer';
import { TypeOrmTanzilStore } from './tanzil-database.store';

const repositoryRoot = resolve(__dirname, '../../../../../..');
const artifactPath = resolve(repositoryRoot, 'database/quran/import/artifacts/tanzil-uthmani-1.1.txt');
const metadataPath = resolve(repositoryRoot, 'database/quran/import/artifacts/quran-data.xml');
const manifestPath = resolve(repositoryRoot, 'database/quran/import/tanzil-uthmani-1.1.manifest.local.json');
const command = process.argv[2]; const dryRun = process.argv.slice(3).includes('--dry-run');

function readEnvironment(): Record<string, string> {
  const file = resolve(repositoryRoot, '.env'); if (!existsSync(file)) return { ...process.env } as Record<string, string>;
  const local = Object.fromEntries(readFileSync(file, 'utf8').split(/\r?\n/u).map((line) => line.trim()).filter((line) => line && !line.startsWith('#') && line.includes('=')).map((line) => { const separator = line.indexOf('='); return [line.slice(0, separator).trim(), line.slice(separator + 1).trim().replace(/^(['"])(.*)\1$/u, '$2')]; }));
  return { ...local, ...process.env } as Record<string, string>;
}
function requireArtifact(path: string, label: string): Buffer { if (!existsSync(path)) throw new Error(`Official Tanzil ${label} artifact is missing at ${path}`); return readFileSync(path); }
function createManifest(textRaw: Buffer, metadataRaw: Buffer): TanzilManifest {
  const provenance = inspectTanzilMetadataProvenance(metadataRaw);
  const provisional: TanzilManifest = { provider: 'Tanzil Project', acquiredAt: new Date().toISOString(), importerVersion: TANZIL_IMPORTER_VERSION, expectedSurahCount: TANZIL_EXPECTED_SURAHS, expectedAyahCount: TANZIL_EXPECTED_AYAHS, parsedDatasetSha256: '', metadataStructuralSha256: '', quranText: { product: 'Tanzil Quran Text', version: '1.1', textType: 'Uthmani', sourceUrl: 'https://tanzil.net/download/', licenseUrl: 'https://tanzil.net/docs/Text_License', filename: 'tanzil-uthmani-1.1.txt', sha256: sha256(textRaw), acquisitionOptions: { outputFormat: 'Text with aya numbers', includePauseMarks: true, includeSajdahSigns: false, includeRubElHizbSigns: false, includeTatweelBelowSuperscriptAlefs: false, includeSequentialTanweens: false } }, metadata: { product: 'Tanzil Quran Metadata', version: provenance.version, sourceUrl: 'https://tanzil.net/docs/Quran_Metadata', filename: 'quran-data.xml', sha256: sha256(metadataRaw), copyright: provenance.copyright, license: provenance.license, provenanceStatus: 'verified-artifact-header' } };
  const dataset = parseTanzilArtifact(textRaw, provisional); const metadata = parseTanzilMetadata(metadataRaw, provisional); crossValidateTanzilData(dataset, metadata);
  provisional.parsedDatasetSha256 = dataset.datasetSha256; provisional.metadataStructuralSha256 = metadata.structuralSha256; return provisional;
}
async function main(): Promise<void> {
  const raw = requireArtifact(artifactPath, 'Quran text'); const metadataRaw = requireArtifact(metadataPath, 'metadata');
  if (command === 'manifest') { const manifest = createManifest(raw, metadataRaw); writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, { encoding: 'utf8', flag: 'wx' }); console.log(`Manifest created: ${manifestPath}`); console.log(`Raw Quran text SHA-256: ${manifest.quranText.sha256}`); console.log(`Raw metadata SHA-256: ${manifest.metadata.sha256}`); console.log(`Parsed dataset SHA-256: ${manifest.parsedDatasetSha256}`); console.log(`Metadata structural SHA-256: ${manifest.metadataStructuralSha256}`); return; }
  if (!existsSync(manifestPath)) throw new Error(`Verified local manifest is missing at ${manifestPath}; run quran:manifest:tanzil after reviewing the official artifact`);
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as TanzilManifest; const dataset = parseTanzilArtifact(raw, manifest); const metadata = parseTanzilMetadata(metadataRaw, manifest); crossValidateTanzilData(dataset, metadata);
  console.log(`Raw Quran text SHA-256: ${dataset.rawSha256}`); console.log(`Raw metadata SHA-256: ${metadata.rawSha256}`); console.log(`Parsed dataset SHA-256: ${dataset.datasetSha256}`); console.log(`Metadata structural SHA-256: ${metadata.structuralSha256}`); console.log(`Surahs: ${dataset.surahCount}`); console.log(`Ayahs: ${dataset.ayahs.length}`); console.log('Duplicates: 0'); console.log('Missing: 0'); console.log('Empty Arabic text: 0'); console.log('Metadata/text count mismatches: 0'); console.log(`Metadata license gate: passed (${metadata.license}, artifact header + official metadata v${manifest.metadata.version} documentation)`);
  if (command === 'validate') { console.log('Database writes: 0 (validation)'); return; }
  if (command !== 'import') throw new Error('Usage: manifest | validate | import [--dry-run]');
  const environment = readEnvironment(); const keys = ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD']; const missing = keys.filter((key) => !environment[key]); if (missing.length > 0) throw new Error(`Missing database settings: ${missing.join(', ')}`);
  const dataSource = new DataSource({ type: 'postgres', host: environment.DB_HOST, port: Number(environment.DB_PORT), database: environment.DB_NAME, username: environment.DB_USER, password: environment.DB_PASSWORD, entities: [], synchronize: false, migrationsRun: false });
  await dataSource.initialize(); try { const store = new TypeOrmTanzilStore(dataSource); const before = await store.inspectCounts(); const result = await new TanzilImporter(store).run(dataset, metadata, dryRun); const after = await store.inspectCounts(); console.log(`Planned surahs: ${metadata.surahs.length}`); console.log(`Planned ayahs: ${dataset.ayahs.length}`); console.log('Planned Tanzil sources: 1'); console.log(`Database writes: ${dryRun ? 0 : result.inserted}`); console.log(`Inserted: ${result.inserted}`); console.log(`Unchanged: ${result.unchanged}`); console.log(`Database counts before: ${JSON.stringify(before)}`); console.log(`Database counts after: ${JSON.stringify(after)}`); if (dryRun && JSON.stringify(before) !== JSON.stringify(after)) throw new Error('Dry-run modified Quran database counts'); } finally { await dataSource.destroy(); }
}
void main().catch((error: unknown) => { console.error(error instanceof Error ? error.message : 'Tanzil import failed'); process.exitCode = 1; });
