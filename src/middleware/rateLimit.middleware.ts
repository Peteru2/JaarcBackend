import rateLimit, { type RateLimitRequestHandler } from 'express-rate-limit';
import { HttpStatus } from '../constants/httpStatus';
import { Messages } from '../constants/messages';

const buildLimiter = (
  windowMs: number,
  max: number,
  message: string
): RateLimitRequestHandler =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message },
    statusCode: HttpStatus.TOO_MANY_REQUESTS,
  });

export const globalLimiter = buildLimiter(
  15 * 60 * 1000,
  300,
  Messages.RATE_LIMIT_EXCEEDED
);

export const authLimiter = buildLimiter(
  15 * 60 * 1000,
  20,
  'Too many login attempts. Please try again in 15 minutes.'
);

export const accountLimiter = buildLimiter(
  15 * 60 * 1000,
  20,
  'Too many attempts. Please try again later.'
);

export const forgotPasswordLimiter = buildLimiter(
  60 * 60 * 1000,
  5,
  'Too many reset requests. Please try again later.'
);

export const contactLimiter = buildLimiter(
  60 * 60 * 1000,
  5,
  'Too many enquiries submitted. Please try again later.'
);

export const investmentLimiter = buildLimiter(
  60 * 60 * 1000,
  3,
  'Too many applications submitted. Please try again later.'
);

export const partnershipLimiter = buildLimiter(
  60 * 60 * 1000,
  5,
  'Too many enquiries submitted. Please try again later.'
);

export const donationCheckoutLimiter = buildLimiter(
  15 * 60 * 1000,
  10,
  'Too many donation attempts. Please try again in a few minutes.'
);

export const donationStatusLimiter = buildLimiter(
  5 * 60 * 1000,
  60,
  'Too many requests. Please slow down.'
);