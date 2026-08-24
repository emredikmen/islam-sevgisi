import { corsOptions, parseAllowedOrigins } from './cors.config';

describe('CORS configuration', () => {
  it('normalizes multiple explicit origins', () => {
    expect(
      parseAllowedOrigins(' https://app.example.com,https://admin.example.com ', 'production'),
    ).toEqual(['https://app.example.com', 'https://admin.example.com']);
  });

  it('rejects wildcard and malformed production configuration', () => {
    expect(() => parseAllowedOrigins('*', 'production')).toThrow('wildcard');
    expect(() => parseAllowedOrigins('example.com', 'production')).toThrow('invalid origin');
  });

  it('allows listed browser origins and rejects unlisted origins', () => {
    const options = corsOptions(['https://app.example.com']);
    const origin = options.origin;
    if (typeof origin !== 'function') throw new Error('Expected a dynamic origin callback');
    let allowedResult: [Error | null, unknown] | undefined;
    let deniedResult: [Error | null, unknown] | undefined;

    origin('https://app.example.com', (error, success) => {
      allowedResult = [error, success];
    });
    origin('https://attacker.example', (error, success) => {
      deniedResult = [error, success];
    });

    expect(options.credentials).toBe(true);
    expect(allowedResult).toEqual([null, true]);
    expect(deniedResult?.[0]).toBeInstanceOf(Error);
    expect(deniedResult?.[1]).toBe(false);
  });
});
