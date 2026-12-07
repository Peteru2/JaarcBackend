import type { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import { ApiError } from '../../utils/ApiError';
import { Messages } from '../../constants/messages';
import { accountService } from './account.service';
import type {
  AcceptInviteInput,
  ChangePasswordInput,
  ResetPasswordInput,
} from './account.validation';

const previewInvite = asyncHandler(async (req: Request, res: Response) => {
  const { token } = req.body as { token: string };
  sendSuccess(res, await accountService.previewInvite(token), 'Invitation is valid.');
});

const acceptInvite = asyncHandler(async (req: Request, res: Response) => {
  const { token, password } = req.body as AcceptInviteInput;
  await accountService.acceptInvite(token, password);
  sendSuccess(res, null, 'Your password has been set. You can now sign in.');
});

const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const { email } = req.body as { email: string };
  await accountService.requestPasswordReset(email);
  sendSuccess(res, null, 'If an account exists for that email, a reset link has been sent.');
});

const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  const { token, password } = req.body as ResetPasswordInput;
  await accountService.resetPassword(token, password);
  sendSuccess(res, null, 'Your password has been reset. You can now sign in.');
});

const changePassword = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized(Messages.UNAUTHORIZED);
  const { currentPassword, newPassword } = req.body as ChangePasswordInput;
  await accountService.changePassword(req.user.id, currentPassword, newPassword);
  sendSuccess(res, null, 'Password changed. Please sign in again.');
});

export const accountController = {
  previewInvite,
  acceptInvite,
  forgotPassword,
  resetPassword,
  changePassword,
};