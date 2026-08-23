import { ApiProperty } from '@nestjs/swagger';
import { SessionResponseDto } from './session-response.dto';
import { ProfileResponseDto } from './profile-response.dto';

export class MeResponseDto extends SessionResponseDto {
  @ApiProperty({ type: ProfileResponseDto, nullable: true })
  profile!: ProfileResponseDto | null;

  @ApiProperty()
  onboardingRequired!: boolean;
}
