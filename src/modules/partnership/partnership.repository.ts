import { prisma } from '../../database/prisma';
import type { Prisma } from '../../generated/prisma/client';

interface FindManyOptions {
  page: number;
  limit: number;
  status?: Prisma.PartnershipEnquiryWhereInput['status'];
  search?: string;
}

const listSelect = {
  id: true,
  referenceNumber: true,
  organisationName: true,
  organisationType: true,
  contactPerson: true,
  supportTypes: true,
  studentsToTrain: true,
  trainingFocus: true,
  status: true,
  createdAt: true,
} satisfies Prisma.PartnershipEnquirySelect;

const create = async (data: Prisma.PartnershipEnquiryCreateInput) =>
  prisma.partnershipEnquiry.create({
    data,
    select: { id: true, referenceNumber: true, createdAt: true },
  });

const findMany = async (options: FindManyOptions) => {
  const where: Prisma.PartnershipEnquiryWhereInput = {
    ...(options.status ? { status: options.status } : {}),
    ...(options.search
      ? {
          OR: [
            { referenceNumber: { contains: options.search, mode: 'insensitive' } },
            { organisationName: { contains: options.search, mode: 'insensitive' } },
            { contactPerson: { contains: options.search, mode: 'insensitive' } },
            { email: { contains: options.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const [enquiries, total] = await Promise.all([
    prisma.partnershipEnquiry.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (options.page - 1) * options.limit,
      take: options.limit,
      select: listSelect,
    }),
    prisma.partnershipEnquiry.count({ where }),
  ]);

  return { enquiries, total };
};

const findById = async (id: string) => prisma.partnershipEnquiry.findUnique({ where: { id } });

const update = async (id: string, data: Prisma.PartnershipEnquiryUpdateInput) =>
  prisma.partnershipEnquiry.update({ where: { id }, data });

const countByStatus = async () =>
  prisma.partnershipEnquiry.groupBy({ by: ['status'], _count: { _all: true } });

const remove = async (id: string) => prisma.partnershipEnquiry.delete({ where: { id } });

export const partnershipRepository = {
  create,
  findMany,
  findById,
  update,
  countByStatus,
  remove,
};