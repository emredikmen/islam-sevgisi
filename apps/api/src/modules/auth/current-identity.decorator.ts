import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthenticatedIdentity } from './models/authenticated-identity';
import { AuthenticatedRequest } from './models/authenticated-request';

export function currentIdentityFactory(
  _data: unknown,
  context: ExecutionContext,
): AuthenticatedIdentity | undefined {
  return context.switchToHttp().getRequest<AuthenticatedRequest>().identity;
}

export const CurrentIdentity = createParamDecorator(currentIdentityFactory);
