import { HttpException, HttpStatus, Inject, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Auth } from 'firebase-admin/auth';
import { DataSource } from 'typeorm';
import { FIREBASE_AUTH } from '../../auth/auth.constants';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { OBJECT_STORAGE, ObjectStoragePort } from '../../storage/object-storage.port';

interface DeletionJob { id:string; userId:string; firebaseUid:string|null; stage:'INTENT_RECORDED'|'STORAGE_DELETED'|'FIREBASE_DELETED'|'COMPLETED' }

@Injectable()
export class AccountDeletionService {
  private readonly logger = new Logger(AccountDeletionService.name);
  constructor(private readonly dataSource:DataSource, private readonly config:ConfigService,
    @Inject(FIREBASE_AUTH) private readonly firebase:Auth|null,
    @Inject(OBJECT_STORAGE) private readonly storage:ObjectStoragePort) {}

  async deleteCurrent(identity:AuthenticatedIdentity):Promise<void>{
    this.requireRecentAuthentication(identity);
    const job=await this.createOrResume(identity.firebaseUid);
    await this.process(job);
  }

  async retry(jobId:string):Promise<void>{
    const rows=await this.dataSource.query<DeletionJob[]>('SELECT id,user_id AS "userId",firebase_uid AS "firebaseUid",stage FROM account_deletion_jobs WHERE id=$1',[jobId]);
    if(!rows[0]) throw new Error('Account deletion job not found');
    await this.process(rows[0]);
  }

  private requireRecentAuthentication(identity:AuthenticatedIdentity):void{
    if(identity.isAnonymous)return;
    const maximum=this.config.get<number>('ACCOUNT_DELETION_MAX_AUTH_AGE_SECONDS',300);
    if(!identity.authTime||Math.floor(Date.now()/1000)-identity.authTime>maximum)
      throw new HttpException('Recent authentication is required before deleting the account',HttpStatus.PRECONDITION_REQUIRED);
  }

  private createOrResume(firebaseUid:string):Promise<DeletionJob>{return this.dataSource.transaction(async manager=>{
    const users=await manager.query<Array<{id:string;status:string}>>('SELECT id,status FROM users WHERE firebase_uid=$1 FOR UPDATE',[firebaseUid]);
    const user=users[0];
    if(!user)throw new HttpException('Application user not found',HttpStatus.NOT_FOUND);
    const roles=await manager.query<Array<{role:string}>>('SELECT role FROM user_roles WHERE user_id=$1',[user.id]);
    if(roles.length)throw new HttpException('Privileged accounts require role removal before account deletion',HttpStatus.CONFLICT);
    const existing=await manager.query<DeletionJob[]>('SELECT id,user_id AS "userId",firebase_uid AS "firebaseUid",stage FROM account_deletion_jobs WHERE user_id=$1',[user.id]);
    if(existing[0])return existing[0];
    await manager.query("UPDATE users SET status='DELETION_PENDING',updated_at=now() WHERE id=$1",[user.id]);
    const rows=await manager.query<DeletionJob[]>('INSERT INTO account_deletion_jobs(user_id,firebase_uid) VALUES($1,$2) RETURNING id,user_id AS "userId",firebase_uid AS "firebaseUid",stage',[user.id,firebaseUid]);
    return rows[0];
  });}

  private async process(job:DeletionJob):Promise<void>{
    try{
      if(job.stage==='INTENT_RECORDED'){
        const keys=await this.ownedKeys(job.userId);
        for(let index=0;index<keys.length;index+=4)await Promise.all(keys.slice(index,index+4).map(key=>this.storage.deleteObject(key)));
        await this.advance(job.id,'STORAGE_DELETED');job.stage='STORAGE_DELETED';
      }
      if(job.stage==='STORAGE_DELETED'){
        if(!this.firebase)throw new Error('FIREBASE_UNAVAILABLE');
        if(job.firebaseUid)try{await this.firebase.deleteUser(job.firebaseUid);}catch(error:unknown){if(!this.firebaseMissing(error))throw error;}
        await this.advance(job.id,'FIREBASE_DELETED');job.stage='FIREBASE_DELETED';
      }
      if(job.stage==='FIREBASE_DELETED')await this.cleanupDatabase(job);
      this.logger.log({event:'account_deletion_completed',userId:job.userId,jobId:job.id});
    }catch(error:unknown){
      await this.dataSource.query("UPDATE account_deletion_jobs SET status='FAILED',error_code=$2,updated_at=now() WHERE id=$1",[job.id,this.safeCode(error)]).catch(()=>undefined);
      this.logger.error({event:'account_deletion_failed',userId:job.userId,jobId:job.id,stage:job.stage,errorCode:this.safeCode(error)});
      throw new ServiceUnavailableException('Account deletion could not be completed');
    }
  }

  private async ownedKeys(userId:string):Promise<string[]>{const rows=await this.dataSource.query<Array<{key:string}>>(`SELECT storage_key AS key FROM media_uploads WHERE owner_user_id=$1 UNION SELECT pm.storage_key AS key FROM post_media pm JOIN posts p ON p.id=pm.post_id WHERE p.author_user_id=$1`,[userId]);return [...new Set(rows.map(row=>row.key))];}
  private advance(id:string,stage:DeletionJob['stage']):Promise<unknown>{return this.dataSource.query("UPDATE account_deletion_jobs SET stage=$2,status='PENDING',error_code=NULL,updated_at=now() WHERE id=$1",[id,stage]);}
  private cleanupDatabase(job:DeletionJob):Promise<void>{return this.dataSource.transaction(async manager=>{
    await manager.query('DELETE FROM profiles WHERE user_id=$1',[job.userId]);
    await manager.query('DELETE FROM post_comment_likes WHERE user_id=$1',[job.userId]);
    await manager.query('DELETE FROM post_comments WHERE author_user_id=$1',[job.userId]);
    await manager.query('DELETE FROM posts WHERE author_user_id=$1',[job.userId]);
    await manager.query('DELETE FROM media_uploads WHERE owner_user_id=$1',[job.userId]);
    for(const table of ['post_likes','post_bookmarks','quran_progress','quran_bookmarks','dhikr_goals','dhikr_progress','dhikr_count_operations','hadith_bookmarks','notification_preferences','dhikr_reminders'])await manager.query(`DELETE FROM ${table} WHERE user_id=$1`,[job.userId]);
    await manager.query('DELETE FROM dhikrs WHERE owner_user_id=$1',[job.userId]);
    await manager.query('DELETE FROM follows WHERE follower_user_id=$1 OR following_user_id=$1',[job.userId]);
    await manager.query('DELETE FROM user_blocks WHERE blocker_user_id=$1 OR blocked_user_id=$1',[job.userId]);
    await manager.query('DELETE FROM devices WHERE user_id=$1',[job.userId]);
    await manager.query('DELETE FROM user_roles WHERE user_id=$1',[job.userId]);
    await manager.query("UPDATE users SET firebase_uid='deleted:'||id::text,email=NULL,phone_number=NULL,status='DELETED',last_login_at=NULL,deleted_at=now(),updated_at=now() WHERE id=$1",[job.userId]);
    await manager.query("UPDATE account_deletion_jobs SET firebase_uid=NULL,status='COMPLETED',stage='COMPLETED',error_code=NULL,completed_at=now(),updated_at=now() WHERE id=$1",[job.id]);
  });}
  private firebaseMissing(error:unknown):boolean{return typeof error==='object'&&error!==null&&'code'in error&&(error as {code?:string}).code==='auth/user-not-found';}
  private safeCode(error:unknown):string{return typeof error==='object'&&error!==null&&'code'in error&&typeof(error as {code?:unknown}).code==='string'?(error as {code:string}).code.slice(0,60):'OPERATION_FAILED';}
}
