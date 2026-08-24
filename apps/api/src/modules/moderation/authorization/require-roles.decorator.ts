import { SetMetadata } from '@nestjs/common';
import { AuthorizationRole } from '../moderation.types';
export const REQUIRED_ROLES = 'required-authorization-roles';
export const RequireRoles = (...roles: AuthorizationRole[]) => SetMetadata(REQUIRED_ROLES, roles);
