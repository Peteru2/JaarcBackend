import { ApiError } from '../../utils/ApiError';
import { verifyPassword } from '../../utils/password';
import { hashPassword } from '../../utils/passwordPolicy';
import { hashToken } from '../../utils/tokens';
import { authEmails } from './auth.emails';
import { authRepository } from './auth.repository';
import { issueToken } from './token.service';

const INVITE_INVALID = 'This invitation link is invalid or has expired. Ask your administrator to send a new one.';
const RESET_INVALID = 'This reset link is invalid or has expired. Please request a new one.';

const findInvite = async (token: string) => {
  const record = await authRepository.findValidToken(hashToken(token), 'INVITE');
  if (!record || record.user.status !== 'INVITED') {
    throw ApiError.badRequest(INVITE_INVALID);
  }
  return record;
};

const previewInvite = async (token: string): Promise<{ name: string; email: string }> => {
  const record = await findInvite(token);
  return { name: record.user.name, email: record.user.email };
};

const acceptInvite = async (token: string, password: string): Promise<void> => {
  const record = await findInvite(token);
  const passwordHash = await hashPassword(password);
  const done = await authRepository.consumeTokenAndSetPassword(
    record.id,
    record.userId,
    passwordHash,
    true
  );
  if (!done) throw ApiError.badRequest(INVITE_INVALID);
};

// Always looks the same from outside, so it cannot be used to find out which emails have accounts.
const requestPasswordReset = async (email: string): Promise<void> => {
  const user = await authRepository.findByEmail(email);
  if (!user || user.status !== 'ACTIVE') return;

  // Stops someone flooding a person's inbox with reset emails.
  const recent = await authRepository.countRecentTokens(
    user.id,
    'PASSWORD_RESET',
    new Date(Date.now() - 60 * 60 * 1000)
  );
  if (recent >= 3) return;

  const token = await issueToken(user.id, 'PASSWORD_RESET');
  void authEmails.sendPasswordReset({ name: user.name, email: user.email, token });
};

const resetPassword = async (token: string, password: string): Promise<void> => {
  const record = await authRepository.findValidToken(hashToken(token), 'PASSWORD_RESET');
  if (!record || record.user.status !== 'ACTIVE') {
    throw ApiError.badRequest(RESET_INVALID);
  }

  const passwordHash = await hashPassword(password);
  const done = await authRepository.consumeTokenAndSetPassword(
    record.id,
    record.userId,
    passwordHash,
    false
  );
  if (!done) throw ApiError.badRequest(RESET_INVALID);
};

const changePassword = async (
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<void> => {
  const user = await authRepository.findById(userId);
  if (!user) throw ApiError.unauthorized('Please sign in again.');

  // A 400, not a 401, so the dashboard does not sign people out for a typo.
  const isValid = await verifyPassword(currentPassword, user.password);
  if (!isValid) throw ApiError.badRequest('Your current password is incorrect.');

  if (currentPassword === newPassword) {
    throw ApiError.badRequest('Choose a new password that is different from the current one.');
  }

  await authRepository.setPassword(user.id, await hashPassword(newPassword));
};

export const accountService = {
  previewInvite,
  acceptInvite,
  requestPasswordReset,
  resetPassword,
  changePassword,
};