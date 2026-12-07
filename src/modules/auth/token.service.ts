import type { UserTokenType } from '../../generated/prisma/client';
import { generateToken } from '../../utils/tokens';
import { authRepository } from './auth.repository';

const TTL_MS: Record<UserTokenType, number> = {
  INVITE: 48 * 60 * 60 * 1000,
  PASSWORD_RESET: 60 * 60 * 1000,
};

// Replaces any earlier unused link of the same kind and returns the raw token for the email.
export const issueToken = async (userId: string, type: UserTokenType): Promise<string> => {
  const { token, tokenHash } = generateToken();
  await authRepository.invalidateUserTokens(userId, type);
  await authRepository.createToken({
    userId,
    type,
    tokenHash,
    expiresAt: new Date(Date.now() + TTL_MS[type]),
  });
  return token;
};