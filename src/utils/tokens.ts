import { createHash, randomBytes } from 'crypto';

export const hashToken = (token: string): string =>
  createHash('sha256').update(token).digest('hex');

// The raw token goes in the email link. Only its hash is stored.
export const generateToken = (): { token: string; tokenHash: string } => {
  const token = randomBytes(32).toString('hex');
  return { token, tokenHash: hashToken(token) };
};