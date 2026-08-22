export class AuthenticationUnavailableError extends Error {
  constructor() {
    super('Authentication service is unavailable');
    this.name = 'AuthenticationUnavailableError';
  }
}
