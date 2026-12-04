import { prisma } from '../../database/prisma';
import type { Prisma } from '../../generated/prisma/client';

interface FindManyOptions {
  page: number;
  limit: number;
  status?: Prisma.DonationWhereInput['status'];
  search?: string;
}

const listSelect = {
  id: true,
  referenceNumber: true,
  donorName: true,
  email: true,
  amount: true,
  amountReceived: true,
  purpose: true,
  candidateCount: true,
  status: true,
  paymentChannel: true,
  paidAt: true,
  createdAt: true,
} satisfies Prisma.DonationSelect;

const create = async (data: Prisma.DonationCreateInput) => prisma.donation.create({ data });

const findById = async (id: string) => prisma.donation.findUnique({ where: { id } });

const findByPaymentReference = async (paymentReference: string) =>
  prisma.donation.findUnique({ where: { paymentReference } });

const findMany = async (options: FindManyOptions) => {
  const where: Prisma.DonationWhereInput = {
    ...(options.status ? { status: options.status } : {}),
    ...(options.search
      ? {
          OR: [
            { referenceNumber: { contains: options.search, mode: 'insensitive' } },
            { paymentReference: { contains: options.search, mode: 'insensitive' } },
            { donorName: { contains: options.search, mode: 'insensitive' } },
            { email: { contains: options.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const [donations, total] = await Promise.all([
    prisma.donation.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (options.page - 1) * options.limit,
      take: options.limit,
      select: listSelect,
    }),
    prisma.donation.count({ where }),
  ]);

  return { donations, total };
};

// Returns true only for the call that actually changed the status, so a receipt
// is sent once even if Paystack's webhook and our own check arrive together.
const markConfirmed = async (
  id: string,
  data: {
    amountReceived: number;
    paystackTransactionId: string;
    paymentChannel: string | null;
    paidAt: Date;
  }
): Promise<boolean> => {
  const result = await prisma.donation.updateMany({
    where: { id, status: { not: 'CONFIRMED' } },
    data: { status: 'CONFIRMED', ...data },
  });
  return result.count === 1;
};

const markFailed = async (id: string) =>
  prisma.donation.updateMany({
    where: { id, status: { not: 'CONFIRMED' } },
    data: { status: 'FAILED' },
  });

const flagForReview = async (id: string, note: string) =>
  prisma.donation.updateMany({
    where: { id, status: { not: 'CONFIRMED' } },
    data: { status: 'PENDING_VERIFICATION', adminNotes: note },
  });

const updateNotes = async (id: string, adminNotes: string | null) =>
  prisma.donation.update({ where: { id }, data: { adminNotes } });

const countByStatus = async () =>
  prisma.donation.groupBy({ by: ['status'], _count: { _all: true } });

const sumConfirmed = async () =>
  prisma.donation.aggregate({
    where: { status: 'CONFIRMED' },
    _sum: { amountReceived: true, candidateCount: true },
  });

const remove = async (id: string) => prisma.donation.delete({ where: { id } });

export const donationRepository = {
  create,
  findById,
  findByPaymentReference,
  findMany,
  markConfirmed,
  markFailed,
  flagForReview,
  updateNotes,
  countByStatus,
  sumConfirmed,
  remove,
};