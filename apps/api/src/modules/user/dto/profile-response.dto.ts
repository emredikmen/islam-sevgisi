import { AccountType } from '@islam-sevgisi/shared';
import { ApiProperty } from '@nestjs/swagger';

export class ProfileResponseDto {
  @ApiProperty({ example: 'emre_35' })
  username!: string;

  @ApiProperty({ example: 'Emre Dikmen' })
  displayName!: string;

  @ApiProperty({ nullable: true })
  bio!: string | null;

  @ApiProperty({ nullable: true })
  avatarUrl!: string | null;

  @ApiProperty({ nullable: true })
  coverUrl!: string | null;

  @ApiProperty({ enum: AccountType })
  accountType!: AccountType;

  @ApiProperty()
  isPrivate!: boolean;
}
