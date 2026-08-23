import { AccountType } from '@islam-sevgisi/shared';
import { ApiProperty } from '@nestjs/swagger';

export class PublicProfileResponseDto {
  @ApiProperty() username!: string;
  @ApiProperty() displayName!: string;
  @ApiProperty({ nullable: true }) bio!: string | null;
  @ApiProperty({ nullable: true }) avatarUrl!: string | null;
  @ApiProperty({ nullable: true }) coverUrl!: string | null;
  @ApiProperty({ enum: AccountType }) accountType!: AccountType;
  @ApiProperty() isPrivate!: boolean;
  @ApiProperty() followerCount!: number;
  @ApiProperty() followingCount!: number;
  @ApiProperty() isSelf!: boolean;
  @ApiProperty() isFollowing!: boolean;
}
