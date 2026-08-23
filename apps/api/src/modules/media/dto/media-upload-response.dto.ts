import { MediaUploadStatus } from '@islam-sevgisi/shared';
import { ApiProperty } from '@nestjs/swagger';

export class MediaUploadIntentResponseDto {
  @ApiProperty({ format: 'uuid' }) uploadId!: string;
  @ApiProperty() uploadUrl!: string;
  @ApiProperty({ example: 'PUT' }) method!: 'PUT';
  @ApiProperty({ example: { 'Content-Type': 'image/jpeg' } }) headers!: Record<string, string>;
  @ApiProperty({ format: 'date-time' }) expiresAt!: string;
}

export class MediaUploadStatusResponseDto {
  @ApiProperty({ format: 'uuid' }) uploadId!: string;
  @ApiProperty({ enum: MediaUploadStatus }) status!: MediaUploadStatus;
}
