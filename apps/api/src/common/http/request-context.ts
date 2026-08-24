import { randomUUID } from 'node:crypto';
import { Request } from 'express';

const REQUEST_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}$/u;

export interface RequestWithId extends Request {
  requestId?: string;
}

export function resolveRequestId(value: string | string[] | undefined): string {
  return typeof value === 'string' && REQUEST_ID_PATTERN.test(value) ? value : randomUUID();
}
