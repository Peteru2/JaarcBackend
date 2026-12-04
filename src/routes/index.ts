import { Router } from 'express';
import { healthRouter } from '../modules/health/health.routes';
import { authRouter } from '../modules/auth/auth.routes';
import { uploadRouter } from '../modules/upload/upload.routes';
import { publicBlogRouter, adminBlogRouter } from '../modules/blog/blog.routes';
import { publicServiceRouter, adminServiceRouter } from '../modules/service/service.routes';
import { publicContactRouter, adminContactRouter } from '../modules/contact/contact.routes';
import { publicEventRouter, adminEventRouter } from '../modules/event/event.routes';
import { sitemapRouter } from '../modules/sitemap/sitemap.routes';
import { publicInvestmentRouter, adminInvestmentRouter } from '../modules/investment/investment.routes';

// import { publicDonationRouter, adminDonationRouter } from '../modules/donation/donation.routes';
import {
  publicPartnershipRouter,
  adminPartnershipRouter,
} from '../modules/partnership/partnership.routes';

import {
  publicDonationRouter,
  adminDonationRouter,
  paystackWebhookRouter,
} from '../modules/donation/donation.routes';



export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/admin/upload', uploadRouter);
apiRouter.use('/posts', publicBlogRouter);
apiRouter.use('/admin/posts', adminBlogRouter);
apiRouter.use('/services', publicServiceRouter);
apiRouter.use('/admin/services', adminServiceRouter);
apiRouter.use('/contact', publicContactRouter);
apiRouter.use('/admin/contact', adminContactRouter);
// apiRouter.use('/donations', publicDonationRouter);
// apiRouter.use('/admin/donations', adminDonationRouter);
apiRouter.use('/partnerships', publicPartnershipRouter);
apiRouter.use('/admin/partnerships', adminPartnershipRouter);
apiRouter.use('/donations', publicDonationRouter);
apiRouter.use('/admin/donations', adminDonationRouter);
apiRouter.use('/webhooks/paystack', paystackWebhookRouter);
apiRouter.use('/events', publicEventRouter);
apiRouter.use('/admin/events', adminEventRouter);
apiRouter.use('/investments', publicInvestmentRouter);
apiRouter.use('/admin/investments', adminInvestmentRouter);

apiRouter.use('/sitemap.xml', sitemapRouter);