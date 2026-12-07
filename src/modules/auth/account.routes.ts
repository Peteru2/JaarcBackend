import { Router } from 'express';
import { validate } from '../../middleware/validate.middleware';
import { authenticate } from '../../middleware/auth.middleware';
import { accountLimiter, forgotPasswordLimiter } from '../../middleware/rateLimit.middleware';
import {
  previewInviteSchema,
  acceptInviteSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
} from './account.validation';
import { accountController } from './account.controller';

export const accountRouter = Router();

accountRouter.post(
  '/invite/preview',
  accountLimiter,
  validate({ body: previewInviteSchema }),
  accountController.previewInvite
);
accountRouter.post(
  '/accept-invite',
  accountLimiter,
  validate({ body: acceptInviteSchema }),
  accountController.acceptInvite
);
accountRouter.post(
  '/forgot-password',
  forgotPasswordLimiter,
  validate({ body: forgotPasswordSchema }),
  accountController.forgotPassword
);
accountRouter.post(
  '/reset-password',
  accountLimiter,
  validate({ body: resetPasswordSchema }),
  accountController.resetPassword
);
accountRouter.post(
  '/change-password',
  authenticate,
  accountLimiter,
  validate({ body: changePasswordSchema }),
  accountController.changePassword
);