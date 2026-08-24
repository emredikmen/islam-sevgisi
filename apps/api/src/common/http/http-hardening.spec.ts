import { Controller, Module, Post } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { NestFactory } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { configureHttpHardening } from './http-hardening';

@Controller('probe')
class ProbeController {
  @Post()
  probe(): { status: string } {
    return { status: 'ok' };
  }
}

@Module({
  imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 2 }])],
  controllers: [ProbeController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
class ProbeModule {}

describe('HTTP hardening integration', () => {
  it('sets security headers, enforces body limits, CORS, and process-local throttling', async () => {
    const app = await NestFactory.create(ProbeModule, { bodyParser: false, logger: false });
    configureHttpHardening(app, {
      environment: 'test',
      allowedOrigins: 'https://app.example.com',
      bodyLimitBytes: 1_024,
      trustProxyHops: 0,
    });
    await app.listen(0, '127.0.0.1');
    const url = `${await app.getUrl()}/probe`;

    try {
      const allowed = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'https://app.example.com' },
        body: '{}',
      });
      expect(allowed.status).toBe(201);
      expect(allowed.headers.get('x-content-type-options')).toBe('nosniff');
      expect(allowed.headers.get('access-control-allow-origin')).toBe('https://app.example.com');

      const second = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      });
      expect(second.status).toBe(201);

      const limited = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      });
      expect(limited.status).toBe(429);

      const oversizedApp = await NestFactory.create(ProbeModule, {
        bodyParser: false,
        logger: false,
      });
      configureHttpHardening(oversizedApp, {
        environment: 'test',
        allowedOrigins: 'https://app.example.com',
        bodyLimitBytes: 1_024,
        trustProxyHops: 0,
      });
      await oversizedApp.listen(0, '127.0.0.1');
      const oversizedUrl = `${await oversizedApp.getUrl()}/probe`;
      try {
        const oversized = await fetch(oversizedUrl, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ value: 'x'.repeat(2_000) }),
        });
        expect(oversized.status).toBe(413);
      } finally {
        await oversizedApp.close();
      }
    } finally {
      await app.close();
    }
  });
});
