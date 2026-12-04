import { prisma } from '../../database/prisma';
import type { Prisma } from '../../generated/prisma/client';

interface FindManyOptions {
  page: number;
  limit: number;
  status?: Prisma.InvestmentApplicationWhereInput['status'];
  search?: string;
}

// The list view only needs a summary, not every personal detail.
const listSelect = {
  id: true,
  referenceNumber: true,
  fullName: true,
  email: true,
  investorCategory: true,
  amount: true,
  returnFrequency: true,
  status: true,
  createdAt: true,
} satisfies Prisma.InvestmentApplicationSelect;

const detailInclude = {
  decidedBy: { select: { id: true, name: true } },
} satisfies Prisma.InvestmentApplicationInclude;

// Atomic in PostgreSQL (INSERT ... ON CONFLICT DO UPDATE), so two
// simultaneous submissions can never get the same number.
const nextCounterValue = async (key: string): Promise<number> => {
  const counter = await prisma.referenceCounter.upsert({
    where: { key },
    create: { key, value: 1 },
    update: { value: { increment: 1 } },
  });
  return counter.value;
};

const create = async (data: Prisma.InvestmentApplicationCreateInput) =>
  prisma.investmentApplication.create({
    data,
    select: { id: true, referenceNumber: true, createdAt: true },
  });

const findMany = async (options: FindManyOptions) => {
  const where: Prisma.InvestmentApplicationWhereInput = {
    ...(options.status ? { status: options.status } : {}),
    ...(options.search
      ? {
          OR: [
            { referenceNumber: { contains: options.search, mode: 'insensitive' } },
            { fullName: { contains: options.search, mode: 'insensitive' } },
            { email: { contains: options.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const [applications, total] = await Promise.all([
    prisma.investmentApplication.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (options.page - 1) * options.limit,
      take: options.limit,
      select: listSelect,
    }),
    prisma.investmentApplication.count({ where }),
  ]);

  return { applications, total };
};

const findById = async (id: string) =>
  prisma.investmentApplication.findUnique({
    where: { id },
    include: detailInclude,
  });

const update = async (id: string, data: Prisma.InvestmentApplicationUpdateInput) =>
  prisma.investmentApplication.update({
    where: { id },
    data,
    include: detailInclude,
  });

const countByStatus = async () =>
  prisma.investmentApplication.groupBy({
    by: ['status'],
    _count: { _all: true },
  });

const remove = async (id: string) =>
  prisma.investmentApplication.delete({ where: { id } });

export const investmentRepository = {
  nextCounterValue,
  create,
  findMany,
  findById,
  update,
  countByStatus,
  remove,
};