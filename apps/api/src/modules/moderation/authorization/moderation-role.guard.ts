import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthenticatedRequest } from '../../auth/models/authenticated-request';
import { AuthorizationRole } from '../moderation.types';
import { ModerationAuthorizationService } from './moderation-authorization.service';
import { REQUIRED_ROLES } from './require-roles.decorator';

@Injectable()
export class ModerationRoleGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly authorization: ModerationAuthorizationService) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<AuthorizationRole[]>(REQUIRED_ROLES, [context.getHandler(), context.getClass()]) ?? [];
    const identity = context.switchToHttp().getRequest<AuthenticatedRequest>().identity;
    if (!identity) throw new ForbiddenException('Moderation access denied');
    const actor = await this.authorization.actor(identity);
    this.authorization.authorize(actor.roles, required);
    return true;
  }
}
