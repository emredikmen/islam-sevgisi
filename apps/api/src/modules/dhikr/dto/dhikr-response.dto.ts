import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DhikrKind, DhikrSourceType } from '@islam-sevgisi/shared';

export class DhikrSourceResponseDto {
  @ApiProperty() code!: string; @ApiProperty() name!: string; @ApiProperty({ enum: DhikrSourceType }) sourceType!: DhikrSourceType;
  @ApiPropertyOptional({ nullable: true }) reference!: string | null; @ApiPropertyOptional({ nullable: true }) sourceUrl!: string | null; @ApiPropertyOptional({ nullable: true }) attributionText!: string | null;
}
export class DhikrItemResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string; @ApiProperty({ enum: DhikrKind }) kind!: DhikrKind; @ApiProperty() title!: string;
  @ApiPropertyOptional({ nullable: true }) arabicText!: string | null; @ApiPropertyOptional({ nullable: true }) transliteration!: string | null; @ApiPropertyOptional({ nullable: true }) meaning!: string | null;
  @ApiPropertyOptional({ nullable: true }) targetCount!: number | null; @ApiProperty() currentCount!: number; @ApiProperty() lifetimeCount!: number; @ApiProperty() isGoalCompleted!: boolean;
  @ApiPropertyOptional({ nullable: true, format: 'date-time' }) lastCountedAt!: string | null; @ApiPropertyOptional({ type: DhikrSourceResponseDto, nullable: true }) source!: DhikrSourceResponseDto | null;
}
export class DhikrListResponseDto { @ApiProperty({ type: [DhikrItemResponseDto] }) items!: DhikrItemResponseDto[]; }
export class DhikrProgressResponseDto {
  @ApiProperty({ format: 'uuid' }) dhikrId!: string; @ApiProperty() currentCount!: number; @ApiProperty() lifetimeCount!: number;
  @ApiPropertyOptional({ nullable: true }) targetCount!: number | null; @ApiProperty() isGoalCompleted!: boolean; @ApiPropertyOptional({ nullable: true, format: 'date-time' }) lastCountedAt!: string | null;
}
