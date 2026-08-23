import { AccountType } from '@islam-sevgisi/shared';
import { ApiProperty } from '@nestjs/swagger';

export class PostAuthorDto {
  @ApiProperty() username!: string;
  @ApiProperty() displayName!: string;
  @ApiProperty({ nullable: true }) avatarUrl!: string | null;
  @ApiProperty({ enum: AccountType }) accountType!: AccountType;
}

export class PostResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ nullable: true }) content!: string | null;
  @ApiProperty({ type: PostAuthorDto }) author!: PostAuthorDto;
  @ApiProperty({ type: [Object], description: 'Empty until media upload support is introduced' }) media!: never[];
  @ApiProperty() likeCount!: number;
  @ApiProperty() isLiked!: boolean;
  @ApiProperty() isBookmarked!: boolean;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
}

export class PostListResponseDto {
  @ApiProperty({ type: [PostResponseDto] }) items!: PostResponseDto[];
  @ApiProperty({ nullable: true }) nextCursor!: string | null;
}
