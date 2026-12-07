import { Router } from 'express';
import type { RequestHandler } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { authorize } from '../middleware/authorize.middleware';
import { healthRouter } from '../modules/health/health.routes';
import { authRouter } from '../modules/auth/auth.routes';
import { accountRouter } from '../modules/auth/account.routes';
import { uploadRouter } from '../modules/upload/upload.routes';
import { publicBlogRouter, adminBlogRouter } from '../modules/blog/blog.routes';
import { publicServiceRouter, adminServiceRouter } from '../modules/service/service.routes';
import { publicContactRouter, adminContactRouter } from '../modules/contact/contact.routes';
import { publicEventRouter, adminEventRouter } from '../modules/event/event.routes';
import {
  publicInvestmentRouter,
  adminInvestmentRouter,
} from '../modules/investment/investment.routes';
import {
  publicPartnershipRouter,
  adminPartnershipRouter,
} from '../modules/partnership/partnership.routes';
import {
  publicDonationRouter,
  adminDonationRouter,
  paystackWebhookRouter,
} from '../modules/donation/donation.routes';
import { adminUserRouter } from '../modules/user/user.routes';
import { sitemapRouter } from '../modules/sitemap/sitemap.routes';

export const apiRouter = Router();

// Who can open each part of the dashboard. Donations, investments and users
// also check roles inside their own routers.
const contentStaff: RequestHandler[] = [authenticate, authorize('SUPER_ADMIN', 'EDITOR')];
const financeStaff: RequestHandler[] = [authenticate, authorize('SUPER_ADMIN', 'FINANCE')];

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/auth', accountRouter);

apiRouter.use('/admin/upload', contentStaff, uploadRouter);
apiRouter.use('/posts', publicBlogRouter);
apiRouter.use('/admin/posts', contentStaff, adminBlogRouter);
apiRouter.use('/services', publicServiceRouter);
apiRouter.use('/admin/services', contentStaff, adminServiceRouter);
apiRouter.use('/contact', publicContactRouter);
apiRouter.use('/admin/contact', contentStaff, adminContactRouter);
apiRouter.use('/events', publicEventRouter);
apiRouter.use('/admin/events', contentStaff, adminEventRouter);

apiRouter.use('/investments', publicInvestmentRouter);
apiRouter.use('/admin/investments', adminInvestmentRouter);
apiRouter.use('/partnerships', publicPartnershipRouter);
apiRouter.use('/admin/partnerships', financeStaff, adminPartnershipRouter);
apiRouter.use('/donations', publicDonationRouter);
apiRouter.use('/admin/donations', adminDonationRouter);
apiRouter.use('/webhooks/paystack', paystackWebhookRouter);

apiRouter.use('/admin/users', adminUserRouter);

apiRouter.use('/sitemap.xml', sitemapRouter);