import { ApiProperty } from '@nestjs/swagger';
import { ReportReason, ReportStatus, ReportTargetType } from '@islam-sevgisi/shared';

export class ModerationReportResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ enum: ReportTargetType }) targetType!: ReportTargetType;
  @ApiProperty({ description: 'Stable target identifier; USER targets use the application user ID' }) targetId!: string;
  @ApiProperty({ enum: ReportReason }) reason!: ReportReason;
  @ApiProperty({ enum: ReportStatus }) status!: ReportStatus;
  @ApiProperty({ nullable: true }) description!: string | null;
  @ApiProperty() createdAt!: Date;
  @ApiProperty({ nullable: true }) reviewedAt!: Date | null;
  @ApiProperty({ nullable: true }) resolutionNote!: string | null;
  @ApiProperty({ nullable: true }) reporterUsername!: string | null;
  @ApiProperty({ nullable: true }) reporterDisplayName!: string | null;
  @ApiProperty({ nullable: true }) assignedUsername!: string | null;
  @ApiProperty({ nullable: true }) assignedDisplayName!: string | null;
  @ApiProperty({ nullable: true, type: Object }) target!: object | null;
  @ApiProperty({ description: 'Server-computed relation to the current moderation actor; not authorization' })
  isAssignedToCurrentActor!: boolean;
}

export class ModerationReportListResponseDto {
  @ApiProperty({ type: [ModerationReportResponseDto] }) items!: ModerationReportResponseDto[];
  @ApiProperty({ nullable: true }) nextCursor!: string | null;
}
