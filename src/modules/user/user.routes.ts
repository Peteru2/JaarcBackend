import { Router } from 'express';
import { validate } from '../../middleware/validate.middleware';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/authorize.middleware';
import { inviteUserSchema, updateUserSchema, idParamSchema } from './user.validation';
import { userController } from './user.controller';

export const adminUserRouter = Router();

adminUserRouter.use(authenticate, authorize('SUPER_ADMIN'));

adminUserRouter.get('/', userController.list);
adminUserRouter.post('/invite', validate({ body: inviteUserSchema }), userController.invite);
adminUserRouter.post(
  '/:id/resend-invite',
  validate({ params: idParamSchema }),
  userController.resendInvite
);
adminUserRouter.patch(
  '/:id',
  validate({ params: idParamSchema, body: updateUserSchema }),
  userController.update
);
adminUserRouter.delete('/:id', validate({ params: idParamSchema }), userController.remove);