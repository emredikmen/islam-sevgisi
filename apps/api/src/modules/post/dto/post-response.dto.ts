import { AccountType, PostMediaType } from '@islam-sevgisi/shared';
import { ApiProperty } from '@nestjs/swagger';

export class PostAuthorDto {
  @ApiProperty() username!: string;
  @ApiProperty() displayName!: string;
  @ApiProperty({ nullable: true }) avatarUrl!: string | null;
  @ApiProperty({ enum: AccountType }) accountType!: AccountType;
}

export class PostMediaResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ enum: PostMediaType }) mediaType!: PostMediaType;
  @ApiProperty({ format: 'uri' }) url!: string;
  @ApiProperty() mimeType!: string;
  @ApiProperty({ nullable: true }) width!: number | null;
  @ApiProperty({ nullable: true }) height!: number | null;
  @ApiProperty({ nullable: true }) durationMs!: number | null;
  @ApiProperty({ minimum: 0 }) sortOrder!: number;
}

export class PostResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ nullable: true }) content!: string | null;
  @ApiProperty({ type: PostAuthorDto }) author!: PostAuthorDto;
  @ApiProperty({ type: [PostMediaResponseDto] }) media!: PostMediaResponseDto[];
  @ApiProperty() likeCount!: number;
  @ApiProperty() commentCount!: number;
  @ApiProperty() isLiked!: boolean;
  @ApiProperty() isBookmarked!: boolean;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
}

export class PostListResponseDto {
  @ApiProperty({ type: [PostResponseDto] }) items!: PostResponseDto[];
  @ApiProperty({ nullable: true }) nextCursor!: string | null;
}
