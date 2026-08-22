import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthenticationUnavailableError } from './authentication-unavailable.error';
import { IdentityTokenVerifier } from './identity-token-verifier';
import { AuthenticatedRequest } from './models/authenticated-request';

@Injectable()
export class FirebaseAuthGuard implements CanActivate {
  constructor(private readonly tokenVerifier: IdentityTokenVerifier) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractBearerToken(request.headers.authorization);

    try {
      request.identity = await this.tokenVerifier.verify(token);
      return true;
    } catch (error: unknown) {
      if (error instanceof AuthenticationUnavailableError) {
        throw new ServiceUnavailableException('Authentication service is unavailable');
      }

      throw new UnauthorizedException();
    }
  }

  private extractBearerToken(authorization: string | string[] | undefined): string {
    if (typeof authorization !== 'string') {
      throw new UnauthorizedException();
    }

    const match = /^Bearer ([^\s]+)$/i.exec(authorization);
    if (!match) {
      throw new UnauthorizedException();
    }

    return match[1];
  }
}
