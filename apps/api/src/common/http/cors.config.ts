import { BadRequestException } from '@nestjs/common';
import { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';

export function parseAllowedOrigins(value: string, environment: string): string[] {
  const origins = [...new Set(value.split(',').map((item) => item.trim()).filter(Boolean))];
  if (origins.length === 0) {
    throw new BadRequestException('CORS_ALLOWED_ORIGINS must contain at least one origin');
  }
  if (environment === 'production' && origins.includes('*')) {
    throw new BadRequestException('CORS wildcard is prohibited in production');
  }
  for (const origin of origins) {
    try {
      const parsed = new URL(origin);
      if (!['http:', 'https:'].includes(parsed.protocol) || parsed.origin !== origin) {
        throw new Error();
      }
    } catch {
      throw new BadRequestException('CORS_ALLOWED_ORIGINS contains an invalid origin');
    }
  }
  return origins;
}

export function corsOptions(origins: string[]): CorsOptions {
  return {
    credentials: true,
    origin: (origin, callback) => {
      if (!origin || origins.includes(origin)) callback(null, true);
      else callback(new Error('Origin is not allowed by CORS'), false);
    },
  };
}
