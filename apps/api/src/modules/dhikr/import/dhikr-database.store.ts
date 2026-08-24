import { DataSource, EntityManager } from 'typeorm';
import { CoreDhikrDataset, DhikrImportPlan, DhikrImportStore, DhikrImportTransaction, DhikrSourceDefinition, PredefinedDhikrDefinition } from './dhikr-importer';

interface SourceRow { id: string; code: string; source_type: string; name: string; reference: string | null; author: string | null; publisher: string | null; source_url: string | null; license_name: string | null; license_url: string | null; attribution_text: string | null; version: string | null; is_active: boolean; }
interface DhikrRow { code: string; kind: string; owner_user_id: string | null; source_code: string; title: string; arabic_text: string | null; transliteration: string | null; meaning_tr: string | null; status: string; deleted_at: Date | null; }

function sourceMatches(row: SourceRow, source: DhikrSourceDefinition): boolean {
  return row.source_type === source.sourceType && row.name === source.name && row.reference === source.reference && row.author === source.author && row.publisher === source.publisher && row.source_url === source.sourceUrl && row.license_name === source.licenseName && row.license_url === source.licenseUrl && row.attribution_text === source.attributionText && row.version === source.version && row.is_active;
}
function dhikrMatches(row: DhikrRow, dhikr: PredefinedDhikrDefinition): boolean {
  return row.kind === 'PREDEFINED' && row.owner_user_id === null && row.source_code === dhikr.sourceCode && row.title === dhikr.title && row.arabic_text === dhikr.arabicText && row.transliteration === dhikr.transliteration && row.meaning_tr === null && row.status === 'ACTIVE' && row.deleted_at === null;
}
async function inspect(query: Pick<DataSource,'query'> | Pick<EntityManager,'query'>, dataset: CoreDhikrDataset): Promise<DhikrImportPlan> {
  const sourceRows = await query.query<SourceRow[]>('SELECT id, code, source_type, name, reference, author, publisher, source_url, license_name, license_url, attribution_text, version, is_active FROM dhikr_sources WHERE code = ANY($1::varchar[])', [dataset.sources.map(({code}) => code)]);
  const sources = new Map(sourceRows.map((row) => [row.code,row]));
  for (const source of dataset.sources) { const row = sources.get(source.code); if (row && !sourceMatches(row, source)) throw new Error(`Existing dhikr source conflicts with ${source.code}`); }
  const dhikrRows = await query.query<DhikrRow[]>('SELECT d.code, d.kind, d.owner_user_id, s.code source_code, d.title, d.arabic_text, d.transliteration, d.meaning_tr, d.status, d.deleted_at FROM dhikrs d LEFT JOIN dhikr_sources s ON s.id=d.source_id WHERE d.code = ANY($1::varchar[])', [dataset.dhikrs.map(({code}) => code)]);
  const dhikrs = new Map(dhikrRows.map((row) => [row.code,row]));
  for (const dhikr of dataset.dhikrs) { const row = dhikrs.get(dhikr.code); if (row && !dhikrMatches(row, dhikr)) throw new Error(`Existing predefined dhikr conflicts with ${dhikr.code}`); }
  return { sourcesToInsert: dataset.sources.length-sources.size, sourcesExisting: sources.size, dhikrsToInsert: dataset.dhikrs.length-dhikrs.size, dhikrsExisting: dhikrs.size };
}

class TypeOrmDhikrTransaction implements DhikrImportTransaction {
  constructor(private readonly manager: EntityManager) {}
  async resolveSources(sources: DhikrSourceDefinition[]): Promise<Map<string,string>> {
    const ids = new Map<string,string>();
    for (const source of sources) {
      const rows = await this.manager.query<SourceRow[]>('SELECT id, code, source_type, name, reference, author, publisher, source_url, license_name, license_url, attribution_text, version, is_active FROM dhikr_sources WHERE code=$1', [source.code]);
      const existing=rows[0]; if (existing) { if (!sourceMatches(existing,source)) throw new Error(`Existing dhikr source conflicts with ${source.code}`); ids.set(source.code,existing.id); continue; }
      const inserted=await this.manager.query<Array<{id:string}>>('INSERT INTO dhikr_sources (code,source_type,name,reference,author,publisher,source_url,license_name,license_url,attribution_text,version,is_active) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,TRUE) RETURNING id',[source.code,source.sourceType,source.name,source.reference,source.author,source.publisher,source.sourceUrl,source.licenseName,source.licenseUrl,source.attributionText,source.version]); ids.set(source.code,inserted[0].id);
    } return ids;
  }
  async resolveDhikrs(dhikrs: PredefinedDhikrDefinition[], sourceIds: Map<string,string>) {
    let inserted=0, unchanged=0;
    for (const dhikr of dhikrs) {
      const rows=await this.manager.query<DhikrRow[]>('SELECT d.code,d.kind,d.owner_user_id,s.code source_code,d.title,d.arabic_text,d.transliteration,d.meaning_tr,d.status,d.deleted_at FROM dhikrs d LEFT JOIN dhikr_sources s ON s.id=d.source_id WHERE d.code=$1',[dhikr.code]); const existing=rows[0];
      if (existing) { if (!dhikrMatches(existing,dhikr)) throw new Error(`Existing predefined dhikr conflicts with ${dhikr.code}`); unchanged+=1; continue; }
      const sourceId=sourceIds.get(dhikr.sourceCode); if (!sourceId) throw new Error(`Resolved source missing for ${dhikr.code}`);
      await this.manager.query("INSERT INTO dhikrs (code,kind,owner_user_id,source_id,title,arabic_text,transliteration,meaning_tr,status) VALUES ($1,'PREDEFINED',NULL,$2,$3,$4,$5,NULL,'ACTIVE')",[dhikr.code,sourceId,dhikr.title,dhikr.arabicText,dhikr.transliteration]); inserted+=1;
    } return {inserted,unchanged};
  }
  async verifyImported(dhikrs: PredefinedDhikrDefinition[]): Promise<void> {
    const rows=await this.manager.query<Array<{count:string}>>('SELECT COUNT(*)::text count FROM dhikrs WHERE kind=\'PREDEFINED\' AND code=ANY($1::varchar[])',[dhikrs.map(({code})=>code)]); if(Number(rows[0]?.count)!==dhikrs.length) throw new Error('Post-import dhikr count verification failed');
  }
}
export class TypeOrmDhikrImportStore implements DhikrImportStore {
  constructor(private readonly dataSource: DataSource) {}
  plan(dataset: CoreDhikrDataset): Promise<DhikrImportPlan> { return inspect(this.dataSource,dataset); }
  transaction<T>(work:(transaction:DhikrImportTransaction)=>Promise<T>):Promise<T>{return this.dataSource.transaction((manager)=>work(new TypeOrmDhikrTransaction(manager)));}
}
