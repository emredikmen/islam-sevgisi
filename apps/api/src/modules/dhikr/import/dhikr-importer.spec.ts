import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { checksumCoreDhikrDataset, CoreDhikrDataset, DhikrImporter, DhikrImportStore, DhikrImportTransaction, validateCoreDhikrDataset } from './dhikr-importer';

const datasetPath=resolve(__dirname,'../../../../../../database/dhikr/datasets/core-v1.json');
const manifestPath=resolve(__dirname,'../../../../../../database/dhikr/datasets/core-v1.manifest.json');
const load=():CoreDhikrDataset=>validateCoreDhikrDataset(JSON.parse(readFileSync(datasetPath,'utf8')) as unknown);

describe('core dhikr dataset',()=>{
  it('contains exactly two sources and five reviewed records',()=>{const d=load();expect(d.sources).toHaveLength(2);expect(d.dhikrs).toHaveLength(5);});
  it('has deterministic tracked checksum',()=>{const d=load();const m=JSON.parse(readFileSync(manifestPath,'utf8')) as {sha256:string};expect(checksumCoreDhikrDataset(d)).toBe(m.sha256);expect(checksumCoreDhikrDataset(d)).toBe(checksumCoreDhikrDataset(load()));});
  it('preserves the exact Arabic payload',()=>expect(load().dhikrs.find(({code})=>code==='astaghfirullah')?.arabicText).toBe('أَسْتَغْفِرُ اللَّهَ'));
  it('requires null meanings',()=>{const d=structuredClone(load());d.dhikrs[0].meaningTr='translation' as never;expect(()=>validateCoreDhikrDataset(d)).toThrow('meaningTr must be null');});
  it('rejects duplicate dhikr codes',()=>{const d=structuredClone(load());d.dhikrs[1].code=d.dhikrs[0].code;expect(()=>validateCoreDhikrDataset(d)).toThrow('Duplicate dhikr code');});
  it('rejects duplicate source codes',()=>{const d=structuredClone(load());d.sources[1].code=d.sources[0].code;expect(()=>validateCoreDhikrDataset(d)).toThrow('Duplicate source code');});
  it('rejects missing sources',()=>{const d=structuredClone(load());d.dhikrs[0].sourceCode='missing';expect(()=>validateCoreDhikrDataset(d)).toThrow('missing source');});
  it.each(['arabicText','transliteration'] as const)('rejects blank %s',field=>{const d=structuredClone(load());d.dhikrs[0][field]=' ';expect(()=>validateCoreDhikrDataset(d)).toThrow(`blank ${field}`);});
  it('rejects unknown fields',()=>{const d=structuredClone(load()) as CoreDhikrDataset&{ownerUserId?:string};d.ownerUserId='spoof';expect(()=>validateCoreDhikrDataset(d)).toThrow('unknown or missing fields');});
  it('requires all records to be predefined',()=>{const d=structuredClone(load());d.dhikrs[0].kind='CUSTOM' as never;expect(()=>validateCoreDhikrDataset(d)).toThrow('must be PREDEFINED');});
});

class MemoryStore implements DhikrImportStore {
  sources=new Set<string>(); dhikrs=new Set<string>(); transactionCalls=0; rollback=false; conflict:string|null=null;
  async plan(dataset:CoreDhikrDataset){if(this.conflict)throw new Error(this.conflict);return{sourcesToInsert:dataset.sources.filter(x=>!this.sources.has(x.code)).length,sourcesExisting:dataset.sources.filter(x=>this.sources.has(x.code)).length,dhikrsToInsert:dataset.dhikrs.filter(x=>!this.dhikrs.has(x.code)).length,dhikrsExisting:dataset.dhikrs.filter(x=>this.dhikrs.has(x.code)).length};}
  async transaction<T>(work:(transaction:DhikrImportTransaction)=>Promise<T>):Promise<T>{this.transactionCalls++;const sourceBefore=new Set(this.sources),dhikrBefore=new Set(this.dhikrs);const tx:DhikrImportTransaction={resolveSources:async(sources)=>{for(const s of sources)this.sources.add(s.code);return new Map(sources.map(s=>[s.code,s.code]));},resolveDhikrs:async(dhikrs)=>{let inserted=0,unchanged=0;for(const d of dhikrs){if(this.dhikrs.has(d.code))unchanged++;else{this.dhikrs.add(d.code);inserted++;}}return{inserted,unchanged};},verifyImported:async()=>{if(this.conflict)throw new Error(this.conflict);}};try{return await work(tx);}catch(error){this.sources=sourceBefore;this.dhikrs=dhikrBefore;this.rollback=true;throw error;}}
}
describe('DhikrImporter',()=>{
  it('dry-run plans without transaction or writes',async()=>{const store=new MemoryStore();const result=await new DhikrImporter(store).run(load(),true);expect(result.plan).toEqual({sourcesToInsert:2,sourcesExisting:0,dhikrsToInsert:5,dhikrsExisting:0});expect(store.transactionCalls).toBe(0);expect(store.sources.size+store.dhikrs.size).toBe(0);});
  it('first import inserts and repeat is a no-op',async()=>{const store=new MemoryStore(),importer=new DhikrImporter(store);const first=await importer.run(load(),false),second=await importer.run(load(),false);expect(first.insertedSources).toBe(2);expect(first.insertedDhikrs).toBe(5);expect(second.insertedSources).toBe(0);expect(second.insertedDhikrs).toBe(0);expect(second.unchangedDhikrs).toBe(5);});
  it.each(['source metadata conflict','Arabic conflict','transliteration conflict','source reassignment conflict'])('fails hard on %s',async conflict=>{const store=new MemoryStore();store.conflict=conflict;await expect(new DhikrImporter(store).run(load(),false)).rejects.toThrow(conflict);});
  it('rolls back a failed transaction',async()=>{const store=new MemoryStore();const original=store.plan.bind(store);store.plan=async d=>{const plan=await original(d);store.conflict='post-write conflict';return plan;};await expect(new DhikrImporter(store).run(load(),false)).rejects.toThrow('post-write conflict');expect(store.rollback).toBe(true);expect(store.sources.size+store.dhikrs.size).toBe(0);});
});
