import { ForbiddenException, Injectable } from '@nestjs/common';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { UserService } from '../../user/services/user.service';
import { AuthorizationRole } from '../moderation.types';
import { ModerationRepository } from '../repositories/moderation.repository';

export interface ModerationActor {
  id: string;
  roles: AuthorizationRole[];
}

@Injectable()
export class ModerationAuthorizationService {
  constructor(
    private readonly users: UserService,
    private readonly moderation: ModerationRepository,
  ) {}

  async actor(identity: AuthenticatedIdentity): Promise<ModerationActor> {
    const user = await this.users.requireActiveRegisteredByFirebaseUid(identity.firebaseUid);
    const storedRoles = await this.moderation.roles(user.id);
    const roles = Object.values(AuthorizationRole).filter((role) => storedRoles.includes(role));
    return { id: user.id, roles };
  }

  async capabilities(identity: AuthenticatedIdentity) {
    const { roles } = await this.actor(identity);
    return {
      roles,
      canAccessModeration: this.hasAnyRole(roles, [AuthorizationRole.MODERATOR, AuthorizationRole.ADMIN]),
      canViewAudit: roles.includes(AuthorizationRole.ADMIN),
    };
  }

  authorize(roles: AuthorizationRole[], required: AuthorizationRole[]): void {
    if (roles.includes(AuthorizationRole.ADMIN) || this.hasAnyRole(roles, required)) return;
    throw new ForbiddenException('Moderation access denied');
  }

  private hasAnyRole(roles: AuthorizationRole[], required: AuthorizationRole[]): boolean {
    return required.some((role) => roles.includes(role));
  }
}
