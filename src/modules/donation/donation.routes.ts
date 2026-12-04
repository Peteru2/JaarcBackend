import { Router } from 'express';
import { validate } from '../../middleware/validate.middleware';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/authorize.middleware';
import {
  donationCheckoutLimiter,
  donationStatusLimiter,
} from '../../middleware/rateLimit.middleware';
import {
  createCheckoutSchema,
  referenceParamSchema,
  listDonationsQuerySchema,
  updateDonationSchema,
  idParamSchema,
} from './donation.validation';
import { donationController } from './donation.controller';

export const publicDonationRouter = Router();

publicDonationRouter.post(
  '/checkout',
  donationCheckoutLimiter,
  validate({ body: createCheckoutSchema }),
  donationController.checkout
);
publicDonationRouter.get(
  '/status/:reference',
  donationStatusLimiter,
  validate({ params: referenceParamSchema }),
  donationController.publicStatus
);

// Protected by Paystack's signature, not by login.
export const paystackWebhookRouter = Router();
paystackWebhookRouter.post('/', donationController.paystackWebhook);

export const adminDonationRouter = Router();

adminDonationRouter.use(authenticate, authorize('SUPER_ADMIN', 'FINANCE'));

adminDonationRouter.get(
  '/',
  validate({ query: listDonationsQuerySchema }),
  donationController.adminList
);
adminDonationRouter.get('/summary', donationController.adminSummary);
adminDonationRouter.get(
  '/:id',
  validate({ params: idParamSchema }),
  donationController.adminGetById
);
adminDonationRouter.patch(
  '/:id',
  validate({ params: idParamSchema, body: updateDonationSchema }),
  donationController.updateNotes
);
adminDonationRouter.post(
  '/:id/recheck',
  validate({ params: idParamSchema }),
  donationController.recheck
);

adminDonationRouter.post(
  '/:id/resend-receipt',
  validate({ params: idParamSchema }),
  donationController.resendReceipt
);

adminDonationRouter.delete(
  '/:id',
  authorize('SUPER_ADMIN'),
  validate({ params: idParamSchema }),
  donationController.remove
);

