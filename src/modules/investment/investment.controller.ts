import type { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import { ApiError } from '../../utils/ApiError';
import { HttpStatus } from '../../constants/httpStatus';
import { Messages } from '../../constants/messages';
import { investmentService } from './investment.service';
import type {
  CreateInvestmentInput,
  ListInvestmentsQuery,
  UpdateInvestmentInput,
} from './investment.validation';

const getAdminId = (req: Request): string => {
  const adminId = req.user?.id;
  if (!adminId) {
    throw ApiError.unauthorized(Messages.UNAUTHORIZED);
  }
  return adminId;
};

const submit = asyncHandler(async (req: Request, res: Response) => {
  const input = req.body as CreateInvestmentInput;
  const result = await investmentService.submit(input, req.ip);
  sendSuccess(
    res,
    result,
    'Your application has been received. Our team will contact you.',
    HttpStatus.CREATED
  );
});

const adminList = asyncHandler(async (req: Request, res: Response) => {
  const query = req.query as unknown as ListInvestmentsQuery;
  const { applications, meta } = await investmentService.getAll(query);
  sendSuccess(res, applications, 'Applications retrieved successfully.', HttpStatus.OK, meta);
});

const adminSummary = asyncHandler(async (_req: Request, res: Response) => {
  const summary = await investmentService.getSummary();
  sendSuccess(res, summary, 'Summary retrieved successfully.');
});

const adminGetById = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const application = await investmentService.getById(id);
  sendSuccess(res, application, 'Application retrieved successfully.');
});

const update = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const input = req.body as UpdateInvestmentInput;
  const application = await investmentService.update(id, input, getAdminId(req));
  sendSuccess(res, application, 'Application updated successfully.');
});

const remove = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  await investmentService.remove(id);
  sendSuccess(res, null, 'Application deleted successfully.');
});

export const investmentController = {
  submit,
  adminList,
  adminSummary,
  adminGetById,
  update,
  remove,
};