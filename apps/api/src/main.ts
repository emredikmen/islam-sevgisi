import { ValidationPipe, VERSION_NEUTRAL, VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { configureHttpHardening } from './common/http/http-hardening';
import { RequestContextMiddleware } from './common/http/request-context.middleware';
import { SafeExceptionFilter } from './common/http/safe-exception.filter';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bodyParser: false });
  const config = app.get(ConfigService);
  const environment = config.getOrThrow<string>('NODE_ENV');
  const bodyLimit = config.getOrThrow<number>('HTTP_BODY_LIMIT_BYTES');
  const trustProxyHops = config.getOrThrow<number>('TRUST_PROXY_HOPS');
  const requestContext = new RequestContextMiddleware();
  app.use(requestContext.use.bind(requestContext));
  configureHttpHardening(app, {
    environment,
    allowedOrigins: config.getOrThrow<string>('CORS_ALLOWED_ORIGINS'),
    bodyLimitBytes: bodyLimit,
    trustProxyHops,
  });
  app.useGlobalFilters(new SafeExceptionFilter());
  app.enableShutdownHooks();

  app.enableVersioning({ type: VersioningType.URI, defaultVersion: VERSION_NEUTRAL });
  app.useGlobalPipes(
    new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }),
  );

  if (config.getOrThrow<boolean>('SWAGGER_ENABLED')) {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle('İslam Sevgisi API')
        .setVersion('0.1')
        .addBearerAuth(
          { type: 'http', scheme: 'bearer', bearerFormat: 'Firebase ID token' },
          'firebase-auth',
        )
        .build(),
    );
    SwaggerModule.setup('api/docs', app, document);
  }

  await app.listen(config.getOrThrow<number>('API_PORT'));
}

void bootstrap();
