import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { NextFunction, Response } from 'express';
import { RequestWithId, resolveRequestId } from './request-context';
@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
  private readonly logger = new Logger('Http');

  use(request: RequestWithId, response: Response, next: NextFunction): void {
    const started = process.hrtime.bigint();
    request.requestId = resolveRequestId(request.headers['x-request-id']);
    response.setHeader('X-Request-Id', request.requestId);
    response.once('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - started) / 1_000_000;
      this.logger.log(
        JSON.stringify({
          timestamp: new Date().toISOString(),
          level: 'info',
          message: 'HTTP request completed',
          requestId: request.requestId,
          method: request.method,
          path: request.path,
          statusCode: response.statusCode,
          durationMs: Number(durationMs.toFixed(2)),
        }),
      );
    });
    next();
  }
}
