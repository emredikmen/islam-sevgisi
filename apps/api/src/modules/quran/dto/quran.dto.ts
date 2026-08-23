import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Matches, Max, Min } from 'class-validator';

export class QuranLocationDto {
  @Type(() => Number) @IsInt() @Min(1) @Max(114) surahNumber!: number;
  @Type(() => Number) @IsInt() @Min(1) ayahNumber!: number;
}

export class QuranSurahParamDto {
  @Type(() => Number) @IsInt() @Min(1) @Max(114) surahNumber!: number;
}

export class TranslationQueryDto {
  @IsOptional() @IsString() @Matches(/^[a-z0-9][a-z0-9._-]{0,99}$/i) translation?: string;
}

export class QuranBookmarkQueryDto extends TranslationQueryDto {
  @IsOptional() @IsString() cursor?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) limit = 20;
}

export class UpdateQuranProgressDto extends QuranLocationDto {}
