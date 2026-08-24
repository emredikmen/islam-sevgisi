import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DataSource } from 'typeorm';
import { TypeOrmDhikrImportStore } from './dhikr-database.store';
import { checksumCoreDhikrDataset, DhikrImporter, validateCoreDhikrDataset } from './dhikr-importer';

const root=resolve(__dirname,'../../../../../..'); const mode=process.argv[2]; const args=process.argv.slice(3).filter((value)=>value!=='--'); const dryRun=args.includes('--dry-run');
function env():Record<string,string>{const file=resolve(root,'.env'); const local=existsSync(file)?Object.fromEntries(readFileSync(file,'utf8').split(/\r?\n/u).map((line)=>line.trim()).filter((line)=>line&&!line.startsWith('#')&&line.includes('=')).map((line)=>{const i=line.indexOf('=');return [line.slice(0,i).trim(),line.slice(i+1).trim().replace(/^(['"])(.*)\1$/u,'$2')];})):{};return {...local,...process.env} as Record<string,string>;}
async function main():Promise<void>{
  if(!['validate','import'].includes(mode)||args.some((value)=>value!=='--dry-run')||(mode==='validate'&&dryRun))throw new Error('Usage: validate | import [--dry-run]');
  const base=resolve(root,'database/dhikr/datasets'); const dataset=validateCoreDhikrDataset(JSON.parse(readFileSync(resolve(base,'core-v1.json'),'utf8')) as unknown); const manifest=JSON.parse(readFileSync(resolve(base,'core-v1.manifest.json'),'utf8')) as {dataset:string;sha256:string}; const checksum=checksumCoreDhikrDataset(dataset);
  if(manifest.dataset!=='core-v1.json'||manifest.sha256!==checksum)throw new Error('Core dhikr dataset checksum mismatch');
  console.log(`Validated sources: ${dataset.sources.length}`); console.log(`Validated predefined dhikrs: ${dataset.dhikrs.length}`); console.log(`Dataset SHA-256: ${checksum}`);
  if(mode==='validate')return;
  const environment=env(); const keys=['DB_HOST','DB_PORT','DB_NAME','DB_USER','DB_PASSWORD']; const missing=keys.filter((key)=>!environment[key]); if(missing.length)throw new Error(`Missing database settings: ${missing.join(', ')}`);
  const dataSource=new DataSource({type:'postgres',host:environment.DB_HOST,port:Number(environment.DB_PORT),database:environment.DB_NAME,username:environment.DB_USER,password:environment.DB_PASSWORD,entities:[],synchronize:false,migrationsRun:false}); await dataSource.initialize();
  try { const result=await new DhikrImporter(new TypeOrmDhikrImportStore(dataSource)).run(dataset,dryRun); console.log(`Plan: ${JSON.stringify(result.plan)}`); console.log(`Database writes: ${dryRun?0:result.insertedSources+result.insertedDhikrs}`); console.log(`Inserted sources: ${result.insertedSources}`); console.log(`Inserted dhikrs: ${result.insertedDhikrs}`); console.log(`Unchanged dhikrs: ${result.unchangedDhikrs}`); } finally {await dataSource.destroy();}
}
void main().catch((error:unknown)=>{console.error(error instanceof Error?error.message:'Dhikr import failed');process.exitCode=1;});
