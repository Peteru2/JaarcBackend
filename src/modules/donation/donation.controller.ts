import type { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import { HttpStatus } from '../../constants/httpStatus';
import type { RawBodyRequest } from '../../utils/rawBody';
import { donationService } from './donation.service';
import type {
  CheckoutInput,
  ListDonationsQuery,
  UpdateDonationInput,
} from './donation.validation';

const checkout = asyncHandler(async (req: Request, res: Response) => {
  const result = await donationService.checkout(req.body as CheckoutInput, req.ip);
  sendSuccess(res, result, 'Payment session created.', HttpStatus.CREATED);
});

const publicStatus = asyncHandler(async (req: Request, res: Response) => {
  const { reference } = req.params as { reference: string };
  const result = await donationService.getPublicStatus(reference);
  sendSuccess(res, result, 'Status retrieved successfully.');
});

const paystackWebhook = asyncHandler(async (req: Request, res: Response) => {
  await donationService.handlePaystackWebhook(
    (req as RawBodyRequest).rawBody,
    req.get('x-paystack-signature')
  );
  res.sendStatus(200);
});

const adminList = asyncHandler(async (req: Request, res: Response) => {
  const query = req.query as unknown as ListDonationsQuery;
  const { donations, meta } = await donationService.getAll(query);
  sendSuccess(res, donations, 'Donations retrieved successfully.', HttpStatus.OK, meta);
});

const adminSummary = asyncHandler(async (_req: Request, res: Response) => {
  sendSuccess(res, await donationService.getSummary(), 'Summary retrieved successfully.');
});

const adminGetById = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  sendSuccess(res, await donationService.getById(id), 'Donation retrieved successfully.');
});

const updateNotes = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const { adminNotes } = req.body as UpdateDonationInput;
  sendSuccess(res, await donationService.updateNotes(id, adminNotes), 'Notes saved.');
});

const recheck = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  sendSuccess(res, await donationService.recheck(id), 'Payment re-checked with Paystack.');
});

const resendReceipt = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  await donationService.resendReceipt(id);
  sendSuccess(res, null, 'Receipt email sent. Check the server log if it does not arrive.');
});

const remove = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  await donationService.remove(id);
  sendSuccess(res, null, 'Donation deleted successfully.');
});

export const donationController = {
  checkout,
  publicStatus,
  paystackWebhook,
  adminList,
  adminSummary,
  adminGetById,
  updateNotes,
  recheck,
  resendReceipt,
  remove,
};