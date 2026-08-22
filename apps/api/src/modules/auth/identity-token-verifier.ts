import { AuthenticatedIdentity } from './models/authenticated-identity';

export abstract class IdentityTokenVerifier {
  abstract verify(token: string): Promise<AuthenticatedIdentity>;
}
