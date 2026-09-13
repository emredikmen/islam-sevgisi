import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../app.module';
import { AccountDeletionService } from './services/account-deletion.service';

async function main(){const argument=process.argv.slice(2).find(value=>value.startsWith('--job='));const jobId=argument?.slice(6);if(!jobId||!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(jobId))throw new Error('Usage: account-deletion:retry -- --job=<uuid>');const app=await NestFactory.createApplicationContext(AppModule,{logger:['error','warn','log']});try{await app.get(AccountDeletionService).retry(jobId);}finally{await app.close();}}
void main().catch((error:unknown)=>{console.error(error instanceof Error?error.message:'Account deletion retry failed');process.exitCode=1;});
