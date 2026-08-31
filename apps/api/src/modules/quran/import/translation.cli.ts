import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DataSource } from 'typeorm';
import { TypeOrmTranslationStore } from './translation-database.store';
import { assertVerifiedLicense, parseTranslationArtifact, TranslationImporter, TranslationImportManifest, TranslationLicenseEvidence } from './translation-importer';

const repositoryRoot = resolve(__dirname, '../../../../../..');
const mode = process.argv[2];
const arguments_ = process.argv.slice(3).filter((value) => value !== '--');
const sourceArgument = arguments_.find((value) => value.startsWith('--source='));
const source = sourceArgument?.slice('--source='.length);
const dryRun = arguments_.includes('--dry-run');
const allowedArguments = new Set(['--source=diyanet', '--source=tr.yazir', '--dry-run']);

function readJson<T>(path: string): T { return JSON.parse(readFileSync(path, 'utf8')) as T; }
function readEnvironment(): Record<string, string> {
  const file = resolve(repositoryRoot, '.env'); if (!existsSync(file)) return { ...process.env } as Record<string, string>;
  const local = Object.fromEntries(readFileSync(file, 'utf8').split(/\r?\n/u).map((line) => line.trim()).filter((line) => line && !line.startsWith('#') && line.includes('=')).map((line) => { const separator = line.indexOf('='); return [line.slice(0, separator).trim(), line.slice(separator + 1).trim().replace(/^(['"])(.*)\1$/u, '$2')]; }));
  return { ...local, ...process.env } as Record<string, string>;
}

async function main(): Promise<void> {
  if (!['validate', 'import'].includes(mode) || arguments_.some((value) => !allowedArguments.has(value)) || !source || !['diyanet', 'tr.yazir'].includes(source) || (mode === 'validate' && dryRun)) throw new Error('Usage: validate|import --source=diyanet|tr.yazir [--dry-run]');
  const base = resolve(repositoryRoot, 'database/quran/translations');
  const isYazir = source === 'tr.yazir';
  const exampleManifestPath = resolve(base, isYazir ? 'tr.yazir.manifest.json' : 'diyanet.manifest.example.json');
  const localManifestPath = resolve(base, `${source}.manifest.local.json`);
  const evidencePath = resolve(base, `licenses/${source}-license-evidence${isYazir ? '' : '.local'}.json`);
  const artifactPath = resolve(base, `artifacts/${isYazir ? 'tr.yazir.txt' : 'diyanet-meal.json'}`);
  const manifestPath = existsSync(localManifestPath) ? localManifestPath : exampleManifestPath;
  const manifest = readJson<TranslationImportManifest>(manifestPath);
  const evidence = existsSync(evidencePath) ? readJson<TranslationLicenseEvidence>(evidencePath) : undefined;
  console.log(`Source candidate: ${manifest.source.code}`);
  console.log(`License status: ${evidence?.status ?? manifest.license.status}`);
  console.log(`License evidence: ${evidence ? 'present' : 'missing'}`);
  console.log(`Artifact: ${existsSync(artifactPath) ? 'present' : 'missing'}`);
  if (mode === 'validate') {
    if (!evidence || (!isYazir && !existsSync(localManifestPath)) || !existsSync(artifactPath)) { console.log('Import eligibility: BLOCKED (license/permission and artifact pending)'); return; }
    assertVerifiedLicense(manifest, evidence); const dataset = parseTranslationArtifact(readFileSync(artifactPath), manifest);
    console.log(`Translation: ${manifest.source.code}`); console.log(`Translator: ${manifest.source.translator ?? manifest.source.name}`); console.log(`Raw SHA-256: ${dataset.rawSha256}`); console.log(`Parsed SHA-256: ${dataset.parsedDatasetSha256}`); console.log(`Surahs: ${dataset.surahCount}`); console.log(`Ayahs: ${dataset.records.length}`); console.log('Duplicates: 0'); console.log('Missing: 0'); console.log('Empty translations: 0'); console.log('Invalid references: 0'); console.log('Source/provenance gate: passed'); console.log('Import eligibility: ELIGIBLE FOR DATABASE DRY-RUN'); return;
  }
  const verifiedSource = assertVerifiedLicense(manifest, evidence); void verifiedSource;
  if (!existsSync(artifactPath)) throw new Error('Translation import blocked: reviewed local artifact is missing');
  const dataset = parseTranslationArtifact(readFileSync(artifactPath), manifest);
  const environment = readEnvironment(); const keys = ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD']; const missing = keys.filter((key) => !environment[key]); if (missing.length > 0) throw new Error(`Missing database settings: ${missing.join(', ')}`);
  const dataSource = new DataSource({ type: 'postgres', host: environment.DB_HOST, port: Number(environment.DB_PORT), database: environment.DB_NAME, username: environment.DB_USER, password: environment.DB_PASSWORD, entities: [], synchronize: false, migrationsRun: false });
  await dataSource.initialize();
  try {
    const store = new TypeOrmTranslationStore(dataSource); const before = await store.inspectCounts(); const result = await new TranslationImporter(store).run(dataset, manifest, evidence, dryRun); const after = await store.inspectCounts();
    console.log(`Validated translations: ${dataset.records.length}`); console.log(`Parsed dataset SHA-256: ${dataset.parsedDatasetSha256}`); console.log(`Database writes: ${dryRun ? 0 : result.inserted}`); console.log(`Inserted: ${result.inserted}`); console.log(`Unchanged: ${result.unchanged}`); console.log(`Database counts before: ${JSON.stringify(before)}`); console.log(`Database counts after: ${JSON.stringify(after)}`);
    if (dryRun && JSON.stringify(before) !== JSON.stringify(after)) throw new Error('Dry-run modified translation database counts');
  } finally { await dataSource.destroy(); }
}
void main().catch((error: unknown) => { console.error(error instanceof Error ? error.message : 'Translation import failed'); process.exitCode = 1; });
