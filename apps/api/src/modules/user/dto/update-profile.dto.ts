import { Transform } from 'class-transformer';
import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateProfileDto {
  @ApiProperty({ example: 'emre_35', minLength: 3, maxLength: 30, pattern: '^[a-z0-9_]+$' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsString()
  @MinLength(3)
  @MaxLength(30)
  @Matches(/^[a-z0-9_]+$/)
  username!: string;

  @ApiProperty({ example: 'Emre Dikmen', minLength: 1, maxLength: 50 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  displayName!: string;

  @ApiPropertyOptional({ example: 'Kısa profil açıklaması', maxLength: 300, nullable: true })
  @Transform(({ value }: { value: unknown }) => {
    if (typeof value !== 'string') {
      return value;
    }
    const normalized = value.trim();
    return normalized.length === 0 ? null : normalized;
  })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  bio?: string | null;
}
