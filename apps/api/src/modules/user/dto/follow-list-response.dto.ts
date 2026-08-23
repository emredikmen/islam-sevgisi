import { AccountType } from '@islam-sevgisi/shared';
import { ApiProperty } from '@nestjs/swagger';

export class FollowListItemDto {
  @ApiProperty() username!: string;
  @ApiProperty() displayName!: string;
  @ApiProperty({ nullable: true }) avatarUrl!: string | null;
  @ApiProperty({ enum: AccountType }) accountType!: AccountType;
  @ApiProperty() isFollowing!: boolean;
}

export class FollowListResponseDto {
  @ApiProperty({ type: [FollowListItemDto] }) items!: FollowListItemDto[];
  @ApiProperty({ nullable: true }) nextCursor!: string | null;
}
