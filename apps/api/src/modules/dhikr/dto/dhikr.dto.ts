import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';

const trimmed = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;
const optionalText = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() || null : value;

export class DhikrIdParamDto { @IsUUID() dhikrId!: string; }
export class CreateCustomDhikrDto {
  @Transform(trimmed) @IsString() @MinLength(1) @MaxLength(100) title!: string;
  @IsOptional() @Transform(optionalText) @IsString() @MaxLength(500) arabicText?: string | null;
  @IsOptional() @Transform(optionalText) @IsString() @MaxLength(500) transliteration?: string | null;
  @IsOptional() @Transform(optionalText) @IsString() @MaxLength(1000) meaning?: string | null;
}
export class UpdateCustomDhikrDto {
  @IsOptional() @Transform(trimmed) @IsString() @MinLength(1) @MaxLength(100) title?: string;
  @IsOptional() @Transform(optionalText) @IsString() @MaxLength(500) arabicText?: string | null;
  @IsOptional() @Transform(optionalText) @IsString() @MaxLength(500) transliteration?: string | null;
  @IsOptional() @Transform(optionalText) @IsString() @MaxLength(1000) meaning?: string | null;
}
export class SetDhikrGoalDto { @Type(() => Number) @IsInt() @Min(1) @Max(1_000_000) targetCount!: number; }
export class CountDhikrDto { @IsUUID() operationId!: string; @Type(() => Number) @IsInt() @Min(1) @Max(10_000) increment!: number; }
