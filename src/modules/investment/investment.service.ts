import type { Prisma } from '../../generated/prisma/client';
import { ApiError, type FieldError } from '../../utils/ApiError';
import { buildPaginationMeta, type PaginationMeta } from '../../utils/ApiResponse';
import { emailService } from '../email/email.service';
import { investmentRepository } from './investment.repository';
import {
  CORPORATE_CATEGORIES,
  type CreateInvestmentInput,
  type ListInvestmentsQuery,
  type UpdateInvestmentInput,
} from './investment.validation';

const DECISION_STATUSES: ReadonlySet<string> = new Set(['APPROVED', 'DECLINED']);

const buildReferenceNumber = async (): Promise<string> => {
  const year = new Date().getFullYear();
  const value = await investmentRepository.nextCounterValue(`investment-${year}`);
  return `JAARC-INV-${year}-${String(value).padStart(4, '0')}`;
};

const submit = async (
  input: CreateInvestmentInput,
  ipAddress: string | undefined
): Promise<{ referenceNumber: string; createdAt: Date }> => {
  if (input.website) {
    throw ApiError.badRequest('Your application could not be processed.');
  }

  const isCorporate = CORPORATE_CATEGORIES.includes(input.investorCategory);
  const referenceNumber = await buildReferenceNumber();

  const application = await investmentRepository.create({
    referenceNumber,

    fullName: input.fullName,
    dateOfBirth: input.dateOfBirth,
    address: input.address,
    phone: input.phone,
    email: input.email,
    occupation: input.occupation,
    nationality: input.nationality,
    stateOfResidence: input.stateOfResidence,
    identificationType: input.identificationType,

    amount: input.amount,
    amountInWords: input.amountInWords,
    returnFrequency: input.returnFrequency,
    durationMonths: input.durationMonths,
    withdrawalAcknowledged: true,

    purposes: input.purposes,
    purposeOther: input.purposes.includes('OTHER') ? input.purposeOther : null,

    fundSources: input.fundSources,
    fundSourceOther: input.fundSources.includes('OTHER') ? input.fundSourceOther : null,
    fundsLawfulConfirmed: true,

    paymentMethod: input.paymentMethod,
    paymentMethodOther: input.paymentMethod === 'OTHER' ? input.paymentMethodOther : null,

    investorCategory: input.investorCategory,
    investorCategoryOther:
      input.investorCategory === 'OTHER' ? input.investorCategoryOther : null,
    registeredName: isCorporate ? input.registeredName : null,
    rcNumber: isCorporate ? input.rcNumber : null,
    authorizedRepresentative: isCorporate ? input.authorizedRepresentative : null,
    representativePosition: isCorporate ? input.representativePosition : null,

    signatureName: input.signatureName,
    ipAddress,
  });

  // Fire-and-forget: the application is saved, so a failed email
  // must not affect the response.
  void emailService.sendInvestmentNotification({
    id: application.id,
    referenceNumber: application.referenceNumber,
    amount: input.amount,
    investorCategory: input.investorCategory,
  });

  // Only return what the success screen needs, never the submitted details.
  return {
    referenceNumber: application.referenceNumber,
    createdAt: application.createdAt,
  };
};

const getAll = async (
  query: ListInvestmentsQuery
): Promise<{ applications: unknown[]; meta: PaginationMeta }> => {
  const { applications, total } = await investmentRepository.findMany(query);
  return { applications, meta: buildPaginationMeta(query.page, query.limit, total) };
};

const getSummary = async (): Promise<{ total: number; byStatus: Record<string, number> }> => {
  const groups = await investmentRepository.countByStatus();
  const byStatus = Object.fromEntries(groups.map((group) => [group.status, group._count._all]));
  const total = groups.reduce((sum, group) => sum + group._count._all, 0);
  return { total, byStatus };
};

const getById = async (id: string) => {
  const application = await investmentRepository.findById(id);
  if (!application) {
    throw ApiError.notFound('Investment application not found.');
  }
  return application;
};

const update = async (id: string, input: UpdateInvestmentInput, adminId: string) => {
  const existing = await getById(id);

  const nextStatus = input.status ?? existing.status;
  const resolve = (incoming: unknown, current: unknown): unknown =>
    incoming === undefined ? current : incoming;

  if (nextStatus === 'APPROVED') {
    const errors: FieldError[] = [];
    const check = (ok: boolean, field: string, message: string): void => {
      if (!ok) errors.push({ field, message });
    };

    check(resolve(input.kycCompleted, existing.kycCompleted) === true, 'kycCompleted', 'KYC must be completed.');
    check(
      resolve(input.agreementExecuted, existing.agreementExecuted) === true,
      'agreementExecuted',
      'The investment agreement must be executed.'
    );
    check(resolve(input.paymentConfirmed, existing.paymentConfirmed) === true, 'paymentConfirmed', 'Payment must be confirmed.');
    check(resolve(input.amountApproved, existing.amountApproved) !== null, 'amountApproved', 'Enter the approved amount.');
    check(resolve(input.approvedPlan, existing.approvedPlan) !== null, 'approvedPlan', 'Select the approved plan.');
    check(
      resolve(input.approvedTermMonths, existing.approvedTermMonths) !== null,
      'approvedTermMonths',
      'Enter the approved term.'
    );
    check(
      resolve(input.approvedReturnRate, existing.approvedReturnRate) !== null,
      'approvedReturnRate',
      'Enter the approved return rate.'
    );

    if (errors.length > 0) {
      throw ApiError.unprocessable('This application cannot be approved yet.', errors);
    }
  }

  // Prisma ignores undefined values, so only fields sent by the admin change.
  const data: Prisma.InvestmentApplicationUpdateInput = {
    status: input.status,
    amountApproved: input.amountApproved,
    approvedPlan: input.approvedPlan,
    approvedTermMonths: input.approvedTermMonths,
    approvedReturnRate: input.approvedReturnRate,
    kycCompleted: input.kycCompleted,
    agreementExecuted: input.agreementExecuted,
    paymentConfirmed: input.paymentConfirmed,
    adminNotes: input.adminNotes,
  };

  const statusChanged = input.status !== undefined && input.status !== existing.status;

  if (statusChanged) {
    if (DECISION_STATUSES.has(nextStatus)) {
      data.decidedBy = { connect: { id: adminId } };
      data.decidedAt = new Date();
    } else if (DECISION_STATUSES.has(existing.status)) {
      // Moved back out of Approved/Declined, so clear the old decision.
      data.decidedBy = { disconnect: true };
      data.decidedAt = null;
    }
  }

  return investmentRepository.update(id, data);
};

const remove = async (id: string): Promise<void> => {
  await getById(id);
  await investmentRepository.remove(id);
};

export const investmentService = {
  submit,
  getAll,
  getSummary,
  getById,
  update,
  remove,
};