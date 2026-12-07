import { hash } from 'bcrypt';
import { randomBytes } from 'crypto';
import { z } from 'zod';

const BCRYPT_ROUNDS = 12;

export const hashPassword = (password: string): Promise<string> => hash(password, BCRYPT_ROUNDS);

// Invited accounts get a password nobody knows, so login is impossible until the invite is accepted.
export const generateUnusablePasswordHash = (): Promise<string> =>
  hashPassword(randomBytes(32).toString('hex'));

export const newPasswordSchema = z
  .string({ required_error: 'Password is required.' })
  .min(10, 'Password must be at least 10 characters.')
  .max(72, 'Password must be at most 72 characters.')
  .refine(
    (value) => /[A-Za-z]/.test(value) && /[0-9]/.test(value),
    'Password must contain letters and numbers.'
  );