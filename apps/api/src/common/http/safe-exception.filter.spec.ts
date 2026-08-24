import {
  ArgumentsHost,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { SafeExceptionFilter } from './safe-exception.filter';

describe('SafeExceptionFilter', () => {
  const json = jest.fn();
  const status = jest.fn(() => ({ json }));
  const host = {
    switchToHttp: () => ({
      getRequest: () => ({ requestId: 'request-123' }),
      getResponse: () => ({ status }),
    }),
  } as unknown as ArgumentsHost;

  beforeEach(() => {
    json.mockClear();
    status.mockClear();
  });

  it('preserves safe application errors and adds the request id', () => {
    new SafeExceptionFilter().catch(new BadRequestException('Invalid input'), host);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      statusCode: 400,
      message: 'Invalid input',
      requestId: 'request-123',
    });
  });

  it.each([
    [new UnauthorizedException('Authentication required'), 401, 'Authentication required'],
    [new ForbiddenException('Operation is not allowed'), 403, 'Operation is not allowed'],
    [new ConflictException('Resource conflict'), 409, 'Resource conflict'],
    [new HttpException('Too many requests', 429), 429, 'Too many requests'],
  ])('preserves a safe %s response', (error, expectedStatus, expectedMessage) => {
    new SafeExceptionFilter().catch(error, host);

    expect(status).toHaveBeenCalledWith(expectedStatus);
    expect(json).toHaveBeenCalledWith({
      statusCode: expectedStatus,
      message: expectedMessage,
      requestId: 'request-123',
    });
  });

  it('does not expose unexpected error details', () => {
    new SafeExceptionFilter().catch(new Error('password=secret SQL SELECT users'), host);

    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({
      statusCode: 500,
      message: 'Internal server error',
      requestId: 'request-123',
    });
  });

  it('maps body-parser limit errors to a controlled 413 response', () => {
    new SafeExceptionFilter().catch({ status: 413, body: 'not returned' }, host);

    expect(status).toHaveBeenCalledWith(413);
    expect(json).toHaveBeenCalledWith({
      statusCode: 413,
      message: 'Payload too large',
      requestId: 'request-123',
    });
  });

  it('does not echo the requested URL in a not-found response', () => {
    new SafeExceptionFilter().catch(
      new NotFoundException('Cannot GET /missing?token=sensitive'),
      host,
    );

    expect(json).toHaveBeenCalledWith({
      statusCode: 404,
      message: 'Not found',
      requestId: 'request-123',
    });
  });
});
