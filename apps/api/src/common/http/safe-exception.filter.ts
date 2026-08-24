import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Response } from 'express';
import { RequestWithId } from './request-context';
@Catch()
export class SafeExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  catch(error: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<RequestWithId>();
    const response = http.getResponse<Response>();
    const known = error instanceof HttpException;
    const externalStatus = this.getExternalClientErrorStatus(error);
    const status = known
      ? error.getStatus()
      : externalStatus ?? HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = HttpStatus[status] ?? 'Error';

    if (known) {
      const body = error.getResponse();
      message = status === 404
        ? 'Not found'
        : typeof body === 'string'
          ? body
          : typeof body === 'object' && body !== null && 'message' in body
            ? (body as { message: string | string[] }).message
            : error.message;
    } else if (externalStatus === HttpStatus.PAYLOAD_TOO_LARGE) {
      message = 'Payload too large';
    } else {
      message = 'Internal server error';
      this.logger.error(
        JSON.stringify({
          message: 'Unexpected request failure',
          requestId: request.requestId,
          errorType: error instanceof Error ? error.name : 'UnknownError',
        }),
      );
    }

    response.status(status).json({ statusCode: status, message, requestId: request.requestId });
  }

  private getExternalClientErrorStatus(error: unknown): number | undefined {
    if (typeof error !== 'object' || error === null || !('status' in error)) return undefined;
    const status = (error as { status?: unknown }).status;
    return status === HttpStatus.PAYLOAD_TOO_LARGE ? status : undefined;
  }
}
