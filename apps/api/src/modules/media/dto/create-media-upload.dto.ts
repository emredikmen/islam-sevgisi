import { PostMediaType } from '@islam-sevgisi/shared';
import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsInt, IsString, Min } from 'class-validator';

export class CreateMediaUploadDto {
  @ApiProperty({ enum: PostMediaType }) @IsEnum(PostMediaType) mediaType!: PostMediaType;
  @ApiProperty({ example: 'image/jpeg' }) @IsString() mimeType!: string;
  @ApiProperty({ minimum: 1 }) @IsInt() @Min(1) sizeBytes!: number;
}
