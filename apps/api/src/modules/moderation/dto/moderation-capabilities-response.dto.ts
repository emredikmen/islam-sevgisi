import { ApiProperty } from '@nestjs/swagger';
import { AuthorizationRole } from '../moderation.types';

export class ModerationCapabilitiesResponseDto {
  @ApiProperty({ enum: AuthorizationRole, isArray: true, description: 'Current user database-backed moderation roles' })
  roles!: AuthorizationRole[];

  @ApiProperty({ description: 'Whether the current user may access role-protected moderation workflows' })
  canAccessModeration!: boolean;

  @ApiProperty({ description: 'Whether the current user may access the ADMIN-only moderation audit log' })
  canViewAudit!: boolean;
}
