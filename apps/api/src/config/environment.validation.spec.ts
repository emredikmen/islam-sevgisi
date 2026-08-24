import { environmentValidationSchema } from './environment.validation';

const requiredDatabase = {
  DB_HOST: 'localhost',
  DB_NAME: 'app_test',
  DB_USER: 'app_test',
  DB_PASSWORD: 'test',
};

describe('environmentValidationSchema', () => {
  it('provides safe development defaults', () => {
    const result = environmentValidationSchema.validate(requiredDatabase);

    expect(result.error).toBeUndefined();
    expect(result.value).toMatchObject({
      NODE_ENV: 'development',
      CORS_ALLOWED_ORIGINS: 'http://localhost:3001',
      SWAGGER_ENABLED: true,
      HTTP_BODY_LIMIT_BYTES: 1_048_576,
      RATE_LIMIT_TTL_MS: 60_000,
      RATE_LIMIT_MAX: 120,
      TRUST_PROXY_HOPS: 0,
    });
  });

  it('requires explicit non-wildcard production origins and disables Swagger by default', () => {
    const missing = environmentValidationSchema.validate({
      ...requiredDatabase,
      NODE_ENV: 'production',
    });
    const wildcard = environmentValidationSchema.validate({
      ...requiredDatabase,
      NODE_ENV: 'production',
      CORS_ALLOWED_ORIGINS: '*',
    });
    const valid = environmentValidationSchema.validate({
      ...requiredDatabase,
      NODE_ENV: 'production',
      CORS_ALLOWED_ORIGINS: 'https://example.com',
    });

    expect(missing.error?.message).toContain('CORS_ALLOWED_ORIGINS');
    expect(wildcard.error?.message).toContain('CORS_ALLOWED_ORIGINS');
    expect(valid.error).toBeUndefined();
    expect((valid.value as Record<string, unknown>).SWAGGER_ENABLED).toBe(false);
  });

  it('parses explicit boolean strings without treating false as truthy', () => {
    const result = environmentValidationSchema.validate({
      ...requiredDatabase,
      SWAGGER_ENABLED: 'false',
      FIREBASE_ENABLED: 'false',
      STORAGE_ENABLED: 'false',
    });

    expect(result.value as Record<string, unknown>).toMatchObject({
      SWAGGER_ENABLED: false,
      FIREBASE_ENABLED: false,
      STORAGE_ENABLED: false,
    });
  });

  it('requires Firebase project configuration only when Firebase is enabled', () => {
    const result = environmentValidationSchema.validate({
      ...requiredDatabase,
      FIREBASE_ENABLED: true,
    });

    expect(result.error?.message).toContain('FIREBASE_PROJECT_ID');
  });
});
