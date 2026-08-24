import { INestApplication } from '@nestjs/common';
import { Express, json, urlencoded } from 'express';
import helmet from 'helmet';
import { corsOptions, parseAllowedOrigins } from './cors.config';

export interface HttpHardeningOptions {
  environment: string;
  allowedOrigins: string;
  bodyLimitBytes: number;
  trustProxyHops: number;
}

export function configureHttpHardening(
  app: INestApplication,
  options: HttpHardeningOptions,
): void {
  if (options.trustProxyHops > 0) {
    const expressApp = app.getHttpAdapter().getInstance() as Express;
    expressApp.set('trust proxy', options.trustProxyHops);
  }
  app.enableCors(
    corsOptions(parseAllowedOrigins(options.allowedOrigins, options.environment)),
  );
  app.use(
    helmet({ contentSecurityPolicy: options.environment === 'development' ? false : undefined }),
  );
  app.use(json({ limit: options.bodyLimitBytes }));
  app.use(urlencoded({ extended: false, limit: options.bodyLimitBytes }));
}
