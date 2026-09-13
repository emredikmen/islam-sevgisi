import { Body, Controller, Delete, HttpCode, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiNoContentResponse, ApiTags } from '@nestjs/swagger';
import { CurrentIdentity } from '../../auth/current-identity.decorator';
import { FirebaseAuthGuard } from '../../auth/firebase-auth.guard';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { CreateUserReportDto } from '../../user/dto/create-user-report.dto';
import { CommentService } from '../services/comment.service';

@ApiTags('comments') @ApiBearerAuth('firebase-auth') @UseGuards(FirebaseAuthGuard) @Controller({path:'comments',version:'1'})
export class CommentsController{
  constructor(private readonly comments:CommentService){}
  @Post(':commentId/like') @HttpCode(204) @ApiNoContentResponse() like(@CurrentIdentity() identity:AuthenticatedIdentity,@Param('commentId',new ParseUUIDPipe({version:'4'})) id:string){return this.comments.like(identity,id);}
  @Delete(':commentId/like') @HttpCode(204) @ApiNoContentResponse() unlike(@CurrentIdentity() identity:AuthenticatedIdentity,@Param('commentId',new ParseUUIDPipe({version:'4'})) id:string){return this.comments.unlike(identity,id);}
  @Delete(':commentId') @HttpCode(204) @ApiNoContentResponse() delete(@CurrentIdentity() identity:AuthenticatedIdentity,@Param('commentId',new ParseUUIDPipe({version:'4'})) id:string){return this.comments.delete(identity,id);}
  @Post(':commentId/report') @HttpCode(204) @ApiNoContentResponse() report(@CurrentIdentity() identity:AuthenticatedIdentity,@Param('commentId',new ParseUUIDPipe({version:'4'})) id:string,@Body() input:CreateUserReportDto){return this.comments.report(identity,id,input);}
}
