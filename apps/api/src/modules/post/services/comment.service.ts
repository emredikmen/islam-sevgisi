import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { AccountType, UserType } from '@islam-sevgisi/shared';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { CreateUserReportDto } from '../../user/dto/create-user-report.dto';
import { ReportService } from '../../user/services/report.service';
import { UserService } from '../../user/services/user.service';
import { CommentListQueryDto, CommentListResponseDto, CommentResponseDto, CreateCommentDto } from '../dto/comment.dto';
import { CommentCursor, CommentRepository, CommentRow } from '../repositories/comment.repository';

const UUID_PATTERN=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
@Injectable()
export class CommentService {
  constructor(private readonly comments:CommentRepository,private readonly users:UserService,private readonly reports:ReportService){}
  async create(identity:AuthenticatedIdentity,postId:string,input:CreateCommentDto):Promise<CommentResponseDto>{const user=await this.writer(identity);const body=input.body.trim();if(!body)throw new BadRequestException('Comment body is required');const id=await this.comments.create(postId,user.id,body);if(!id)throw new NotFoundException('Post not found');const row=await this.comments.find(id,user.id);if(!row)throw new NotFoundException('Comment not found');return this.response(row,user.id,true);}
  async list(identity:AuthenticatedIdentity,postId:string,query:CommentListQueryDto):Promise<CommentListResponseDto>{const user=await this.users.requireActiveByFirebaseUid(identity.firebaseUid);const cursor=query.cursor?this.decode(query.cursor):undefined;const rows=await this.comments.list(postId,user.id,query.limit+1,cursor);const page=rows.slice(0,query.limit);const last=page.at(-1);return{items:page.map(row=>this.response(row,user.id,user.userType===UserType.REGISTERED)),nextCursor:rows.length>query.limit&&last?this.encode(last):null};}
  async like(identity:AuthenticatedIdentity,id:string):Promise<void>{const user=await this.writer(identity);if(!await this.comments.like(id,user.id))throw new NotFoundException('Comment not found');}
  async unlike(identity:AuthenticatedIdentity,id:string):Promise<void>{const user=await this.writer(identity);if(!await this.comments.unlike(id,user.id))throw new NotFoundException('Comment not found');}
  async delete(identity:AuthenticatedIdentity,id:string):Promise<void>{const user=await this.writer(identity);const row=await this.comments.find(id,user.id);if(!row)throw new NotFoundException('Comment not found');if(row.authorUserId!==user.id)throw new ForbiddenException('Only the author can delete this comment');if(!await this.comments.softDelete(id,user.id))throw new NotFoundException('Comment not found');}
  async report(identity:AuthenticatedIdentity,id:string,input:CreateUserReportDto):Promise<void>{const user=await this.users.requireActiveByFirebaseUid(identity.firebaseUid);const row=await this.comments.find(id,user.id);if(!row)throw new NotFoundException('Comment not found');await this.reports.reportComment(identity,id,row.authorUserId,input);}
  private async writer(identity:AuthenticatedIdentity){const user=await this.users.requireActiveByFirebaseUid(identity.firebaseUid);if(user.userType!==UserType.REGISTERED)throw new ForbiddenException('Registration is required for this action');return user;}
  private response(row:CommentRow,userId:string,personal:boolean):CommentResponseDto{return{id:row.id,body:row.body,author:{username:row.username,displayName:row.displayName,avatarUrl:row.avatarUrl,accountType:row.accountType as AccountType},likeCount:Number(row.likeCount),viewerHasLiked:personal&&Boolean(row.viewerHasLiked),viewerCanDelete:personal&&row.authorUserId===userId,createdAt:new Date(row.createdAt).toISOString()};}
  private encode(row:CommentRow):string{return Buffer.from(JSON.stringify({createdAt:new Date(row.createdAt).toISOString(),id:row.id})).toString('base64url');}
  private decode(value:string):CommentCursor{try{const parsed=JSON.parse(Buffer.from(value,'base64url').toString('utf8')) as Record<string,unknown>;if(typeof parsed.createdAt!=='string'||typeof parsed.id!=='string'||!UUID_PATTERN.test(parsed.id))throw new Error();const createdAt=new Date(parsed.createdAt);if(Number.isNaN(createdAt.getTime()))throw new Error();return{createdAt,id:parsed.id};}catch{throw new BadRequestException('Cursor is invalid');}}
}
