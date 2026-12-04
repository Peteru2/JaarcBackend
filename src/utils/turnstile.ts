import { env } from '../config/env';
import { ApiError } from './ApiError';
import { logger } from './logger';

interface TurnstileResponse {
  success: boolean;
  'error-codes'?: string[];
}

export const verifyTurnstile = async (
  token: string | undefined,
  ipAddress: string | undefined
): Promise<void> => {
  if (!env.TURNSTILE_SECRET_KEY) {
    if (env.isProduction) {
      logger.warn('TURNSTILE_SECRET_KEY is not set, so the bot check was skipped.');
    }
    return;
  }

  if (!token) {
    throw ApiError.badRequest('Please complete the verification check.');
  }

  const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token });
  if (ipAddress) body.set('remoteip', ipAddress);

  let result: TurnstileResponse;
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body,
      signal: AbortSignal.timeout(10_000),
    });
    result = (await response.json()) as TurnstileResponse;
  } catch (error) {
    logger.error({ err: error }, 'Turnstile verification request failed.');
    throw ApiError.badRequest('Verification could not be completed. Please try again.');
  }

  if (!result.success) {
    logger.warn({ codes: result['error-codes'] }, 'Turnstile check failed.');
    throw ApiError.badRequest('Verification failed. Please refresh the page and try again.');
  }
};