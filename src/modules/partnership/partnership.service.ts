import { ApiError } from '../../utils/ApiError';
import { buildPaginationMeta, type PaginationMeta } from '../../utils/ApiResponse';
import { generateReferenceNumber } from '../../utils/referenceNumber';
import { emailService } from '../email/email.service';
import { partnershipRepository } from './partnership.repository';
import type {
  CreatePartnershipInput,
  ListPartnershipsQuery,
  UpdatePartnershipInput,
} from './partnership.validation';

const submit = async (
  input: CreatePartnershipInput,
  ipAddress: string | undefined
): Promise<{ referenceNumber: string; createdAt: Date }> => {
  if (input.honeypot) {
    throw ApiError.badRequest('Your enquiry could not be processed.');
  }

  const isSponsorship = input.supportTypes.includes('SPONSORSHIP');
  const referenceNumber = await generateReferenceNumber('PTN');

  const enquiry = await partnershipRepository.create({
    referenceNumber,
    organisationName: input.organisationName,
    organisationType: input.organisationType,
    organisationTypeOther:
      input.organisationType === 'OTHER' ? input.organisationTypeOther : null,
    contactPerson: input.contactPerson,
    contactRole: input.contactRole,
    email: input.email,
    phone: input.phone,
    website: input.website,
    supportTypes: input.supportTypes,
    supportTypeOther: input.supportTypes.includes('OTHER') ? input.supportTypeOther : null,
    studentsToTrain: isSponsorship ? input.studentsToTrain : null,
    trainingFocus: isSponsorship ? input.trainingFocus : [],
    message: input.message,
    ipAddress,
  });

  void emailService.sendPartnershipNotification({
    id: enquiry.id,
    referenceNumber: enquiry.referenceNumber,
    organisationName: input.organisationName,
    supportTypes: input.supportTypes,
    studentsToTrain: isSponsorship ? input.studentsToTrain : null,
  });

  return { referenceNumber: enquiry.referenceNumber, createdAt: enquiry.createdAt };
};

const getAll = async (
  query: ListPartnershipsQuery
): Promise<{ enquiries: unknown[]; meta: PaginationMeta }> => {
  const { enquiries, total } = await partnershipRepository.findMany(query);
  return { enquiries, meta: buildPaginationMeta(query.page, query.limit, total) };
};

const getSummary = async (): Promise<{ total: number; byStatus: Record<string, number> }> => {
  const groups = await partnershipRepository.countByStatus();
  const byStatus = Object.fromEntries(groups.map((group) => [group.status, group._count._all]));
  const total = groups.reduce((sum, group) => sum + group._count._all, 0);
  return { total, byStatus };
};

const getById = async (id: string) => {
  const enquiry = await partnershipRepository.findById(id);
  if (!enquiry) {
    throw ApiError.notFound('Partnership enquiry not found.');
  }
  return enquiry;
};

const update = async (id: string, input: UpdatePartnershipInput) => {
  await getById(id);
  return partnershipRepository.update(id, {
    status: input.status,
    adminNotes: input.adminNotes,
  });
};

const remove = async (id: string): Promise<void> => {
  await getById(id);
  await partnershipRepository.remove(id);
};

export const partnershipService = { submit, getAll, getSummary, getById, update, remove };