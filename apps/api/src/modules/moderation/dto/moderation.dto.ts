import { ReportReason, ReportStatus, ReportTargetType } from '@islam-sevgisi/shared';
import { Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';
import { ModerationAction } from '../moderation.types';
export class ReportIdParamDto { @IsUUID('4') reportId!: string }
export class PostIdParamDto { @IsUUID('4') postId!: string }
export class UsernameParamDto { @Matches(/^[a-z0-9_]{3,30}$/u) username!: string }
export class UserIdParamDto { @IsUUID('4') userId!: string }
export class ModerationReportQueryDto { @IsOptional() @IsEnum(ReportStatus) status: ReportStatus = ReportStatus.PENDING; @IsOptional() @IsEnum(ReportTargetType) targetType?: ReportTargetType; @IsOptional() @IsEnum(ReportReason) reason?: ReportReason; @IsOptional() @IsString() cursor?: string; @Type(() => Number) @IsOptional() @IsInt() @Min(1) @Max(50) limit=20 }
export class ModerationNoteDto { @IsOptional() @IsString() @MaxLength(2000) note?: string }
export class ModerationActionDto extends ModerationNoteDto { @IsOptional() @IsUUID('4') reportId?: string }
export class AuditQueryDto { @IsOptional() @Matches(/^[a-z0-9_]{3,30}$/u) actorUsername?: string; @IsOptional() @IsEnum(ModerationAction) action?: ModerationAction; @IsOptional() @IsIn(['REPORT','POST','USER']) targetType?: 'REPORT'|'POST'|'USER'; @IsOptional() @IsString() cursor?: string; @Type(() => Number) @IsOptional() @IsInt() @Min(1) @Max(50) limit=20 }
