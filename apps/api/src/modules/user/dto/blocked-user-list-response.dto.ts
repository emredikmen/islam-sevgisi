import { ApiProperty } from '@nestjs/swagger';

export class BlockedUserListItemDto {
  @ApiProperty() userId!: string;
  @ApiProperty() username!: string;
  @ApiProperty() displayName!: string;
  @ApiProperty({ nullable: true }) avatarUrl!: string | null;
}

export class BlockedUserListResponseDto {
  @ApiProperty({ type: [BlockedUserListItemDto] }) items!: BlockedUserListItemDto[];
  @ApiProperty({ nullable: true }) nextCursor!: string | null;
}
