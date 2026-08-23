import { UserStatus, UserType } from '@islam-sevgisi/shared';
import { ApiProperty } from '@nestjs/swagger';

export class SessionResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: UserType })
  userType!: UserType;

  @ApiProperty({ enum: UserStatus })
  status!: UserStatus;

  @ApiProperty({ nullable: true, example: 'user@example.com' })
  email!: string | null;

  @ApiProperty({ nullable: true, example: '+905555555555' })
  phoneNumber!: string | null;
}
