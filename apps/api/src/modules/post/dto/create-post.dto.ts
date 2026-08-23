import { Transform } from 'class-transformer';
import { ArrayMaxSize, ArrayUnique, IsArray, IsOptional, IsString, IsUUID, MaxLength, MinLength, ValidateIf } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePostDto {
  @ApiPropertyOptional({ minLength: 1, maxLength: 3000, nullable: true })
  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() || undefined : value)
  @ValidateIf((input: CreatePostDto) => !input.mediaUploadIds?.length || input.content !== undefined)
  @IsString() @MinLength(1) @MaxLength(3000)
  content?: string;

  @ApiPropertyOptional({ type: [String], format: 'uuid', maxItems: 4 })
  @IsOptional() @IsArray() @ArrayMaxSize(4) @ArrayUnique() @IsUUID('4', { each: true })
  mediaUploadIds?: string[];
}
