import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthenticatedRequest } from '../../auth/models/authenticated-request';
import { UserService } from '../../user/services/user.service';
import { AuthorizationRole } from '../moderation.types';
import { ModerationRepository } from '../repositories/moderation.repository';
import { REQUIRED_ROLES } from './require-roles.decorator';

@Injectable()
export class ModerationRoleGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly users: UserService, private readonly moderation: ModerationRepository) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<AuthorizationRole[]>(REQUIRED_ROLES, [context.getHandler(), context.getClass()]) ?? [];
    const identity = context.switchToHttp().getRequest<AuthenticatedRequest>().identity;
    if (!identity) throw new ForbiddenException('Moderation access denied');
    const user = await this.users.requireActiveRegisteredByFirebaseUid(identity.firebaseUid);
    const roles = await this.moderation.roles(user.id);
    if (roles.includes(AuthorizationRole.ADMIN) || required.some((role) => roles.includes(role))) return true;
    throw new ForbiddenException('Moderation access denied');
  }
}
