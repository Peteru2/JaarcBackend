import type { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import { HttpStatus } from '../../constants/httpStatus';
import { partnershipService } from './partnership.service';
import type {
  CreatePartnershipInput,
  ListPartnershipsQuery,
  UpdatePartnershipInput,
} from './partnership.validation';

const submit = asyncHandler(async (req: Request, res: Response) => {
  const result = await partnershipService.submit(req.body as CreatePartnershipInput, req.ip);
  sendSuccess(
    res,
    result,
    'Thank you for your interest in partnering with JAARC. Our team will be in touch.',
    HttpStatus.CREATED
  );
});

const adminList = asyncHandler(async (req: Request, res: Response) => {
  const query = req.query as unknown as ListPartnershipsQuery;
  const { enquiries, meta } = await partnershipService.getAll(query);
  sendSuccess(res, enquiries, 'Enquiries retrieved successfully.', HttpStatus.OK, meta);
});

const adminSummary = asyncHandler(async (_req: Request, res: Response) => {
  const summary = await partnershipService.getSummary();
  sendSuccess(res, summary, 'Summary retrieved successfully.');
});

const adminGetById = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const enquiry = await partnershipService.getById(id);
  sendSuccess(res, enquiry, 'Enquiry retrieved successfully.');
});

const update = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const enquiry = await partnershipService.update(id, req.body as UpdatePartnershipInput);
  sendSuccess(res, enquiry, 'Enquiry updated successfully.');
});

const remove = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  await partnershipService.remove(id);
  sendSuccess(res, null, 'Enquiry deleted successfully.');
});

export const partnershipController = {
  submit,
  adminList,
  adminSummary,
  adminGetById,
  update,
  remove,
};