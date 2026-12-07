import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../../config/env';
import { ApiError } from '../../utils/ApiError';
import { HttpStatus } from '../../constants/httpStatus';
import { Messages } from '../../constants/messages';
import { verifyPassword } from '../../utils/password';
import { authRepository } from './auth.repository';
import type {
  AuthenticatedUser,
  JwtPayload,
  LoginResult,
} from './auth.types';

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

export type VerifiedToken = JwtPayload & { iat?: number };

const signToken = (payload: JwtPayload): string => {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
    issuer: 'jaarc-api',
  };
  return jwt.sign(payload, env.JWT_SECRET, options);
};

export const verifyToken = (token: string): VerifiedToken => {
  const decoded = jwt.verify(token, env.JWT_SECRET, {
    issuer: 'jaarc-api',
  });

  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    typeof decoded.sub !== 'string' ||
    typeof (decoded as Record<string, unknown>)['email'] !== 'string'
  ) {
    throw ApiError.unauthorized(Messages.INVALID_TOKEN);
  }

  return {
    sub: decoded.sub,
    email: (decoded as Record<string, unknown>)['email'] as string,
    ...(typeof decoded.iat === 'number' ? { iat: decoded.iat } : {}),
  };
};

const login = async (
  email: string,
  password: string
): Promise<LoginResult> => {
  const user = await authRepository.findByEmail(email);

  if (!user) {
    // Hash a dummy value so response timing does not reveal whether
    // the email exists in the database.
    await verifyPassword(password, '$2b$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidiu');
    throw ApiError.unauthorized(Messages.INVALID_CREDENTIALS);
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    throw new ApiError(
      HttpStatus.TOO_MANY_REQUESTS,
      'Too many failed attempts. Please try again in a few minutes.'
    );
  }

  const isPasswordValid = await verifyPassword(password, user.password);

  if (!isPasswordValid) {
    const attempts = user.failedLoginAttempts + 1;
    const shouldLock = attempts >= MAX_FAILED_ATTEMPTS;
    await authRepository.recordFailedLogin(
      user.id,
      shouldLock ? 0 : attempts,
      shouldLock ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null
    );
    throw ApiError.unauthorized(Messages.INVALID_CREDENTIALS);
  }

  // Only said after the password is right, so it does not reveal which emails exist.
  if (user.status !== 'ACTIVE') {
    throw ApiError.forbidden('This account is not active. Please contact your administrator.');
  }

  await authRepository.recordSuccessfulLogin(user.id);

  const token = signToken({ sub: user.id, email: user.email });

  return {
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
    token,
    expiresIn: env.JWT_EXPIRES_IN,
  };
};

const getCurrentUser = async (
  userId: string,
  issuedAt?: number
): Promise<AuthenticatedUser> => {
  const user = await authRepository.findById(userId);

  // Looked up on every request, so disabling an account or changing a role is immediate.
  if (!user || user.status !== 'ACTIVE') {
    throw ApiError.unauthorized(Messages.INVALID_TOKEN);
  }

  // A password change or reset ends every older session.
  if (
    issuedAt !== undefined &&
    user.passwordChangedAt &&
    Math.floor(user.passwordChangedAt.getTime() / 1000) > issuedAt
  ) {
    throw ApiError.unauthorized(Messages.INVALID_TOKEN);
  }

  return { id: user.id, email: user.email, name: user.name, role: user.role };
};

export const authService = {
  login,
  getCurrentUser,
  verifyToken,
};