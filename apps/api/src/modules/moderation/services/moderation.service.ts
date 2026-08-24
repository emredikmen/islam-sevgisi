import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { UserService } from '../../user/services/user.service';
import { AuditQueryDto, ModerationActionDto, ModerationNoteDto, ModerationReportQueryDto } from '../dto/moderation.dto';
import { ModerationConflictError } from '../moderation.types';
import { ModerationCursor, ModerationRepository } from '../repositories/moderation.repository';

@Injectable()
export class ModerationService {
  constructor(private readonly repository: ModerationRepository, private readonly users: UserService) {}
  async reports(identity:AuthenticatedIdentity,query:ModerationReportQueryDto){await this.actor(identity);const rows=await this.repository.listReports(query,query.limit+1,this.cursor(query.cursor));return this.ascendingPage(rows,query.limit);}
  async report(identity:AuthenticatedIdentity,id:string){await this.actor(identity);const row=await this.repository.detail(id);if(!row)throw new NotFoundException('Report not found');return row;}
  async claim(identity:AuthenticatedIdentity,id:string){const actor=await this.actor(identity);await this.run(()=>this.repository.claim(id,actor.id));return this.report(identity,id);}
  async release(identity:AuthenticatedIdentity,id:string){const actor=await this.actor(identity);await this.run(()=>this.repository.release(id,actor.id));}
  async resolve(identity:AuthenticatedIdentity,id:string,dto:ModerationNoteDto){const actor=await this.actor(identity);await this.run(()=>this.repository.finalize(id,actor.id,'RESOLVED',dto.note?.trim()||null));return this.report(identity,id);}
  async reject(identity:AuthenticatedIdentity,id:string,dto:ModerationNoteDto){const actor=await this.actor(identity);await this.run(()=>this.repository.finalize(id,actor.id,'REJECTED',dto.note?.trim()||null));return this.report(identity,id);}
  async removePost(identity:AuthenticatedIdentity,id:string,dto:ModerationActionDto){const actor=await this.actor(identity);await this.run(()=>this.repository.moderatePost(id,actor.id,'REMOVE',dto.reportId,dto.note?.trim()||null));}
  async restorePost(identity:AuthenticatedIdentity,id:string,dto:ModerationActionDto){const actor=await this.actor(identity);await this.run(()=>this.repository.moderatePost(id,actor.id,'RESTORE',dto.reportId,dto.note?.trim()||null));}
  async suspendUser(identity:AuthenticatedIdentity,username:string,dto:ModerationActionDto){const actor=await this.actor(identity);await this.run(()=>this.repository.moderateUser(username,actor.id,actor.roles,'SUSPEND',dto.reportId,dto.note?.trim()||null));}
  async reactivateUser(identity:AuthenticatedIdentity,username:string,dto:ModerationActionDto){const actor=await this.actor(identity);await this.run(()=>this.repository.moderateUser(username,actor.id,actor.roles,'REACTIVATE',dto.reportId,dto.note?.trim()||null));}
  async audit(identity:AuthenticatedIdentity,query:AuditQueryDto){await this.actor(identity);const rows=await this.repository.listAudit(query,query.limit+1,this.cursor(query.cursor));const page=rows.slice(0,query.limit);const last=page.at(-1);return{items:page,nextCursor:rows.length>query.limit&&last?this.encode(last.createdAt,last.id):null};}
  private async actor(identity:AuthenticatedIdentity){const user=await this.users.requireActiveRegisteredByFirebaseUid(identity.firebaseUid);return{id:user.id,roles:await this.repository.roles(user.id)};}
  private ascendingPage<T extends {createdAt:Date;id:string}>(rows:T[],limit:number){const page=rows.slice(0,limit);const last=page.at(-1);return{items:page,nextCursor:rows.length>limit&&last?this.encode(last.createdAt,last.id):null};}
  private encode(createdAt:Date,id:string){return Buffer.from(JSON.stringify({createdAt:new Date(createdAt).toISOString(),id})).toString('base64url');}
  private cursor(value?:string):ModerationCursor|undefined{if(!value)return undefined;try{const data=JSON.parse(Buffer.from(value,'base64url').toString('utf8')) as Record<string,unknown>;const createdAt=new Date(String(data.createdAt));if(Number.isNaN(createdAt.valueOf())||typeof data.id!=='string'||!/^[0-9a-f-]{36}$/iu.test(data.id))throw new Error();return{createdAt,id:data.id};}catch{throw new BadRequestException('Pagination cursor is invalid');}}
  private async run(action:()=>Promise<void>){try{await action();}catch(error:unknown){if(!(error instanceof ModerationConflictError))throw error;if(error.code==='NOT_FOUND')throw new NotFoundException('Moderation target not found');if(error.code==='SELF_ACTION'||error.code==='HIERARCHY'||error.code==='NOT_ASSIGNED')throw new ForbiddenException('Moderation action is not permitted');throw new ConflictException('Moderation state conflict');}}
}
