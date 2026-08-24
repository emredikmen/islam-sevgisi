import { Transform, Type } from 'class-transformer';
import { ArrayUnique, IsArray, IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SEARCH_TYPES, SearchType } from '../search.types';

export class SearchQueryDto {
  @ApiProperty({ minLength: 2, maxLength: 100, example: 'synthetic query' })
  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim().replace(/\s+/gu, ' ') : value)
  @IsString() @MinLength(2) @MaxLength(100) q!: string;

  @ApiPropertyOptional({ description: 'Comma-separated search sections', enum: SearchType, isArray: true })
  @Transform(({ value }: { value: unknown }) => value === undefined ? [...SEARCH_TYPES] : (Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : value))
  @Transform(({ value }: { value: unknown }) => {
    if (!Array.isArray(value)) return value;
    const items = value as unknown[];
    return items.map((item): unknown => typeof item === 'string' ? item.trim().toUpperCase() : item);
  })
  @IsArray() @ArrayUnique() @IsEnum(SearchType, { each: true }) types: SearchType[] = [...SEARCH_TYPES];

  @ApiPropertyOptional({ default: 5, minimum: 1, maximum: 20 })
  @Type(() => Number) @IsOptional() @IsInt() @Min(1) @Max(20) limitPerType = 5;
}
