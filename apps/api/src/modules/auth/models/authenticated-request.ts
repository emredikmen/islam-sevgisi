import { AuthenticatedIdentity } from './authenticated-identity';

export interface AuthenticatedRequest {
  headers: { authorization?: string | string[] };
  identity?: AuthenticatedIdentity;
}
