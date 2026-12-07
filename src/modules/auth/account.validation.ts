import { z } from 'zod';
import { emailSchema } from '../../utils/validation';
import { newPasswordSchema } from '../../utils/passwordPolicy';

const tokenSchema = z.string().trim().min(32).max(128);

export const previewInviteSchema = z.object({ token: tokenSchema });

export const acceptInviteSchema = z.object({
  token: tokenSchema,
  password: newPasswordSchema,
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z.object({
  token: tokenSchema,
  password: newPasswordSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password.').max(200),
  newPassword: newPasswordSchema,
});

export type AcceptInviteInput = z.infer<typeof acceptInviteSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;