import { HttpError, readText } from '../middlewares/http-error.js';

export function readEmail(value: unknown): string {
  const email = readText(value, 'email', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, 'Enter a valid email address.', 'email');
  }
  return email;
}

export function readPassword(value: unknown, min: number): string {
  if (typeof value !== 'string' || value.length < min || value.length > 128 || !value.trim()) {
    throw new HttpError(400, `Enter a password with ${min} to 128 characters.`, 'password');
  }
  return value;
}
