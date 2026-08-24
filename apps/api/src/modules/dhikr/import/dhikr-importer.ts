import { createHash } from 'node:crypto';

export const CORE_DHIKR_VERSION = 'core-v1';
export const CORE_DHIKR_CODES = ['alhamdulillah', 'allahu-akbar', 'astaghfirullah', 'subhanallah', 'tahlil-after-prayer'] as const;
const CODE_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

export interface DhikrSourceDefinition {
  code: string; sourceType: 'QURAN' | 'HADITH' | 'BOOK' | 'OTHER'; name: string; reference: string | null;
  author: string | null; publisher: string | null; sourceUrl: string | null; licenseName: string | null;
  licenseUrl: string | null; attributionText: string | null; version: string | null;
}
export interface PredefinedDhikrDefinition {
  code: string; kind: 'PREDEFINED'; title: string; arabicText: string; transliteration: string;
  meaningTr: null; sourceCode: string;
}
export interface CoreDhikrDataset { version: string; sources: DhikrSourceDefinition[]; dhikrs: PredefinedDhikrDefinition[]; }
export interface DhikrImportPlan { sourcesToInsert: number; sourcesExisting: number; dhikrsToInsert: number; dhikrsExisting: number; }
export interface DhikrImportTransaction {
  resolveSources(sources: DhikrSourceDefinition[]): Promise<Map<string, string>>;
  resolveDhikrs(dhikrs: PredefinedDhikrDefinition[], sourceIds: Map<string, string>): Promise<{ inserted: number; unchanged: number }>;
  verifyImported(dhikrs: PredefinedDhikrDefinition[]): Promise<void>;
}
export interface DhikrImportStore {
  plan(dataset: CoreDhikrDataset): Promise<DhikrImportPlan>;
  transaction<T>(work: (transaction: DhikrImportTransaction) => Promise<T>): Promise<T>;
}

function exactKeys(record: Record<string, unknown>, keys: readonly string[], label: string): void {
  const actual = Object.keys(record).sort(); const expected = [...keys].sort();
  if (actual.length !== expected.length || actual.some((key, index) => key !== expected[index])) throw new Error(`${label} contains unknown or missing fields`);
}

export function validateCoreDhikrDataset(input: unknown): CoreDhikrDataset {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Core dhikr dataset must be an object');
  const root = input as Record<string, unknown>; exactKeys(root, ['version', 'sources', 'dhikrs'], 'Dataset');
  if (root.version !== CORE_DHIKR_VERSION || !Array.isArray(root.sources) || !Array.isArray(root.dhikrs)) throw new Error('Core dhikr dataset structure is invalid');
  if (root.sources.length !== 2) throw new Error('Core dhikr dataset must contain exactly 2 sources');
  if (root.dhikrs.length !== 5) throw new Error('Core dhikr dataset must contain exactly 5 dhikrs');
  const sources = root.sources.map((value, index) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`Source ${index} is invalid`);
    const source = value as Record<string, unknown>; exactKeys(source, ['code','sourceType','name','reference','author','publisher','sourceUrl','licenseName','licenseUrl','attributionText','version'], `Source ${index}`);
    if (typeof source.code !== 'string' || !CODE_PATTERN.test(source.code)) throw new Error(`Source ${index} has invalid code`);
    if (!['QURAN','HADITH','BOOK','OTHER'].includes(String(source.sourceType))) throw new Error(`Source ${source.code} has invalid type`);
    if (typeof source.name !== 'string' || source.name.trim().length === 0) throw new Error(`Source ${source.code} has blank name`);
    for (const field of ['reference','author','publisher','sourceUrl','licenseName','licenseUrl','attributionText','version']) if (source[field] !== null && typeof source[field] !== 'string') throw new Error(`Source ${source.code} has invalid ${field}`);
    return source as unknown as DhikrSourceDefinition;
  });
  if (new Set(sources.map(({ code }) => code)).size !== sources.length) throw new Error('Duplicate source code');
  const sourceCodes = new Set(sources.map(({ code }) => code));
  const dhikrs = root.dhikrs.map((value, index) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`Dhikr ${index} is invalid`);
    const dhikr = value as Record<string, unknown>; exactKeys(dhikr, ['code','kind','title','arabicText','transliteration','meaningTr','sourceCode'], `Dhikr ${index}`);
    if (typeof dhikr.code !== 'string' || !CODE_PATTERN.test(dhikr.code)) throw new Error(`Dhikr ${index} has invalid code`);
    if (dhikr.kind !== 'PREDEFINED') throw new Error(`Dhikr ${dhikr.code} must be PREDEFINED`);
    for (const field of ['title','arabicText','transliteration']) if (typeof dhikr[field] !== 'string' || dhikr[field].trim().length === 0) throw new Error(`Dhikr ${dhikr.code} has blank ${field}`);
    if (dhikr.meaningTr !== null) throw new Error(`Dhikr ${dhikr.code} meaningTr must be null for core-v1`);
    if (typeof dhikr.sourceCode !== 'string' || !sourceCodes.has(dhikr.sourceCode)) throw new Error(`Dhikr ${dhikr.code} references a missing source`);
    return dhikr as unknown as PredefinedDhikrDefinition;
  });
  if (new Set(dhikrs.map(({ code }) => code)).size !== dhikrs.length) throw new Error('Duplicate dhikr code');
  const actualCodes = [...dhikrs.map(({ code }) => code)].sort();
  if (actualCodes.some((code, index) => code !== CORE_DHIKR_CODES[index])) throw new Error('Core dhikr semantic code set is invalid');
  return { version: CORE_DHIKR_VERSION, sources, dhikrs };
}

export function checksumCoreDhikrDataset(dataset: CoreDhikrDataset): string {
  const canonical = {
    sources: [...dataset.sources].sort((a,b) => a.code.localeCompare(b.code)).map((source) => [source.code,source.sourceType,source.name,source.reference,source.author,source.publisher,source.sourceUrl,source.licenseName,source.licenseUrl,source.attributionText,source.version]),
    dhikrs: [...dataset.dhikrs].sort((a,b) => a.code.localeCompare(b.code)).map((dhikr) => [dhikr.code,dhikr.title,dhikr.arabicText,dhikr.transliteration,dhikr.sourceCode]),
  };
  return createHash('sha256').update(JSON.stringify(canonical), 'utf8').digest('hex');
}

export class DhikrImporter {
  constructor(private readonly store: DhikrImportStore) {}
  async run(dataset: CoreDhikrDataset, dryRun: boolean) {
    const plan = await this.store.plan(dataset);
    if (dryRun) return { plan, insertedSources: 0, insertedDhikrs: 0, unchangedDhikrs: plan.dhikrsExisting };
    return this.store.transaction(async (transaction) => {
      const sourceIds = await transaction.resolveSources(dataset.sources);
      const result = await transaction.resolveDhikrs(dataset.dhikrs, sourceIds);
      await transaction.verifyImported(dataset.dhikrs);
      return { plan, insertedSources: plan.sourcesToInsert, insertedDhikrs: result.inserted, unchangedDhikrs: result.unchanged };
    });
  }
}
