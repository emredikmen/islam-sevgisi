import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUUID, Matches, Max, Min } from 'class-validator';

const CODE = /^[a-z0-9]+(?:[._-][a-z0-9]+)*$/u;
export class CollectionCodeParamDto { @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u) collectionCode!: string; }
export class HadithReferenceParamDto extends CollectionCodeParamDto { @Matches(/^[A-Za-z0-9][A-Za-z0-9._~-]*$/u) referenceKey!: string; }
export class HadithIdParamDto { @IsUUID('4') hadithId!: string; }
export class HadithSourceQueryDto {
  @IsOptional() @Matches(CODE) originalSource?: string;
  @IsOptional() @Matches(CODE) translationSource?: string;
}
export class HadithListQueryDto extends HadithSourceQueryDto {
  @IsOptional() @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u) bookCode?: string;
  @IsOptional() @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u) topicCode?: string;
  @IsOptional() @IsString() cursor?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) limit = 20;
}
export class HadithBookmarkQueryDto extends HadithSourceQueryDto {
  @IsOptional() @IsString() cursor?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) limit = 20;
}
