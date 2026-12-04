import { Router } from 'express';
import { validate } from '../../middleware/validate.middleware';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/authorize.middleware';
import { partnershipLimiter } from '../../middleware/rateLimit.middleware';
import {
  createPartnershipSchema,
  listPartnershipsQuerySchema,
  updatePartnershipSchema,
  idParamSchema,
} from './partnership.validation';
import { partnershipController } from './partnership.controller';

export const publicPartnershipRouter = Router();

publicPartnershipRouter.post(
  '/',
  partnershipLimiter,
  validate({ body: createPartnershipSchema }),
  partnershipController.submit
);

export const adminPartnershipRouter = Router();

// All logged-in staff can view partnership enquiries.
adminPartnershipRouter.use(authenticate);

adminPartnershipRouter.get(
  '/',
  validate({ query: listPartnershipsQuerySchema }),
  partnershipController.adminList
);
adminPartnershipRouter.get('/summary', partnershipController.adminSummary);
adminPartnershipRouter.get(
  '/:id',
  validate({ params: idParamSchema }),
  partnershipController.adminGetById
);
adminPartnershipRouter.patch(
  '/:id',
  validate({ params: idParamSchema, body: updatePartnershipSchema }),
  partnershipController.update
);
adminPartnershipRouter.delete(
  '/:id',
  authorize('SUPER_ADMIN'),
  validate({ params: idParamSchema }),
  partnershipController.remove
);