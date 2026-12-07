import { isObjectIdOrHexString } from 'mongoose';

export class HttpError extends Error {
  constructor(public status: number, message: string, public field?: string) {
    super(message);
  }
}

export function readBody(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new HttpError(400, 'Send a JSON object.');
  }

  return value as Record<string, unknown>;
}

export function readId(value: unknown, field?: string): string {
  if (typeof value !== 'string' || !isObjectIdOrHexString(value)) {
    throw new HttpError(400, 'Invalid ID.', field);
  }

  return value.toLowerCase();
}

export function readText(value: unknown, field: string, max: number, min = 1): string {
  const text = typeof value === 'string' ? value.trim() : '';

  if (text.length < min || text.length > max) {
    throw new HttpError(400, `Enter between ${min} and ${max} characters.`, field);
  }

  return text;
}
