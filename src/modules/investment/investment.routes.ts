import { Router } from 'express';
import { validate } from '../../middleware/validate.middleware';
import { authenticate } from '../../middleware/auth.middleware';
import { investmentLimiter } from '../../middleware/rateLimit.middleware';
import {
  createInvestmentSchema,
  listInvestmentsQuerySchema,
  updateInvestmentSchema,
  idParamSchema,
} from './investment.validation';
import { investmentController } from './investment.controller';

export const publicInvestmentRouter = Router();

publicInvestmentRouter.post(
  '/',
  investmentLimiter,
  validate({ body: createInvestmentSchema }),
  investmentController.submit
);

export const adminInvestmentRouter = Router();

adminInvestmentRouter.use(authenticate);

adminInvestmentRouter.get(
  '/',
  validate({ query: listInvestmentsQuerySchema }),
  investmentController.adminList
);
// Must come before '/:id', or "summary" is treated as an id.
adminInvestmentRouter.get('/summary', investmentController.adminSummary);
adminInvestmentRouter.get(
  '/:id',
  validate({ params: idParamSchema }),
  investmentController.adminGetById
);
adminInvestmentRouter.patch(
  '/:id',
  validate({ params: idParamSchema, body: updateInvestmentSchema }),
  investmentController.update
);
adminInvestmentRouter.delete(
  '/:id',
  validate({ params: idParamSchema }),
  investmentController.remove
);