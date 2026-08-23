import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DataSource } from 'typeorm';
import { parseTanzilArtifact, sha256, TANZIL_EXPECTED_AYAHS, TANZIL_IMPORTER_VERSION, TanzilImporter, TanzilManifest } from './tanzil-importer';
import { TypeOrmTanzilStore } from './tanzil-database.store';

const repositoryRoot = resolve(__dirname, '../../../../../..');
const artifactPath = resolve(repositoryRoot, 'database/quran/import/artifacts/tanzil-uthmani-1.1.txt');
const manifestPath = resolve(repositoryRoot, 'database/quran/import/tanzil-uthmani-1.1.manifest.local.json');
const command = process.argv[2]; const dryRun = process.argv.slice(3).includes('--dry-run');

function readEnvironment(): Record<string, string> {
  const file = resolve(repositoryRoot, '.env'); if (!existsSync(file)) return { ...process.env } as Record<string, string>;
  const local = Object.fromEntries(readFileSync(file, 'utf8').split(/\r?\n/u).map((line) => line.trim()).filter((line) => line && !line.startsWith('#') && line.includes('=')).map((line) => { const separator = line.indexOf('='); return [line.slice(0, separator).trim(), line.slice(separator + 1).trim().replace(/^(['"])(.*)\1$/u, '$2')]; }));
  return { ...local, ...process.env } as Record<string, string>;
}
function requireArtifact(): Buffer { if (!existsSync(artifactPath)) throw new Error(`Official Tanzil artifact is missing at ${artifactPath}`); return readFileSync(artifactPath); }
function createManifest(raw: Buffer): TanzilManifest {
  return { provider: 'Tanzil Project', product: 'Tanzil Quran Text', version: '1.1', textType: 'Uthmani', sourceUrl: 'https://tanzil.net/download/', licenseUrl: 'https://tanzil.net/docs/Text_License', acquiredAt: new Date().toISOString(), sha256: sha256(raw), expectedAyahCount: TANZIL_EXPECTED_AYAHS, importerVersion: TANZIL_IMPORTER_VERSION, options: { outputFormat: 'Text with aya numbers', includePauseMarks: true, includeSajdahSigns: false, includeRubElHizbSigns: false, includeTatweelBelowSuperscriptAlefs: false, includeSequentialTanweens: false } };
}
async function main(): Promise<void> {
  const raw = requireArtifact();
  if (command === 'manifest') { const manifest = createManifest(raw); writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, { encoding: 'utf8', flag: 'wx' }); console.log(`Manifest created: ${manifestPath}`); console.log(`Raw SHA-256: ${manifest.sha256}`); return; }
  if (!existsSync(manifestPath)) throw new Error(`Verified local manifest is missing at ${manifestPath}; run quran:manifest:tanzil after reviewing the official artifact`);
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as TanzilManifest; const dataset = parseTanzilArtifact(raw, manifest);
  console.log(`Raw SHA-256: ${dataset.rawSha256}`); console.log(`Parsed dataset SHA-256: ${dataset.datasetSha256}`); console.log(`Surahs: ${dataset.surahCount}`); console.log(`Ayahs: ${dataset.ayahs.length}`); console.log('Duplicates: 0'); console.log('Missing: 0'); console.log('Empty Arabic text: 0');
  if (command === 'validate' || dryRun) { console.log('Database writes: 0 (validation/dry-run)'); return; }
  if (command !== 'import') throw new Error('Usage: manifest | validate | import [--dry-run]');
  const environment = readEnvironment(); const keys = ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD']; const missing = keys.filter((key) => !environment[key]); if (missing.length > 0) throw new Error(`Missing database settings: ${missing.join(', ')}`);
  const dataSource = new DataSource({ type: 'postgres', host: environment.DB_HOST, port: Number(environment.DB_PORT), database: environment.DB_NAME, username: environment.DB_USER, password: environment.DB_PASSWORD, entities: [], synchronize: false, migrationsRun: false });
  await dataSource.initialize(); try { const result = await new TanzilImporter(new TypeOrmTanzilStore(dataSource)).run(dataset, false); console.log(`Inserted: ${result.inserted}`); console.log(`Unchanged: ${result.unchanged}`); } finally { await dataSource.destroy(); }
}
void main().catch((error: unknown) => { console.error(error instanceof Error ? error.message : 'Tanzil import failed'); process.exitCode = 1; });
