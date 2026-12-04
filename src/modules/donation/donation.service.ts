import { randomBytes } from 'crypto';
import type { Donation } from '../../generated/prisma/client';
import { env } from '../../config/env';
import { ApiError } from '../../utils/ApiError';
import { buildPaginationMeta, type PaginationMeta } from '../../utils/ApiResponse';
import { generateReferenceNumber } from '../../utils/referenceNumber';
import { logger } from '../../utils/logger';
import { verifyTurnstile } from '../../utils/turnstile';
import { CANDIDATE_SPONSORSHIP_NAIRA } from './donation.constants';
import { donationEmails } from './donation.emails';
import { donationRepository } from './donation.repository';
import { isValidPaystackSignature, paystackClient } from './paystack.client';
import type { CheckoutInput, ListDonationsQuery } from './donation.validation';

type PublicStatus = 'paid' | 'pending' | 'failed';

const toKobo = (naira: number): number => Math.round(naira * 100);

const toPublicStatus = (status: Donation['status']): PublicStatus => {
  if (status === 'CONFIRMED') return 'paid';
  if (status === 'FAILED') return 'failed';
  return 'pending';
};

const checkout = async (
  input: CheckoutInput,
  ipAddress: string | undefined
): Promise<{ authorizationUrl: string; paymentReference: string }> => {
  if (input.website) {
    throw ApiError.badRequest('Your donation could not be processed.');
  }

  await verifyTurnstile(input.turnstileToken, ipAddress);

  const isCandidates = input.type === 'CANDIDATES';
  const amountNaira =
    input.type === 'CANDIDATES'
      ? input.candidateCount * CANDIDATE_SPONSORSHIP_NAIRA
      : input.amount;

  const referenceNumber = await generateReferenceNumber('DON');
  // Hard to guess, so the public status page cannot be used to look at other donations.
  const paymentReference = `jaarc-${randomBytes(16).toString('hex')}`;

  const donation = await donationRepository.create({
    referenceNumber,
    paymentReference,
    donorName: input.donorName,
    email: input.email,
    phone: input.phone,
    message: input.message,
    amount: amountNaira,
    purpose: isCandidates ? 'CANDIDATE_SPONSORSHIP' : 'GENERAL',
    candidateCount: input.type === 'CANDIDATES' ? input.candidateCount : null,
    status: 'PENDING_PAYMENT',
    ipAddress,
  });

  try {
    const session = await paystackClient.initialize({
      email: input.email,
      amount: toKobo(amountNaira),
      currency: 'NGN',
      reference: paymentReference,
      callback_url: `${env.SITE_URL.replace(/\/$/, '')}/donate/thank-you`,
      metadata: {
        referenceNumber,
        purpose: donation.purpose,
        candidateCount: donation.candidateCount,
      },
    });

    return { authorizationUrl: session.authorization_url, paymentReference };
  } catch (error) {
    await donationRepository.markFailed(donation.id);
    throw error;
  }
};

// The only place a donation becomes CONFIRMED. It asks Paystack directly and
// checks the amount, so neither the browser nor a forged webhook can mark a gift as paid.
const confirmByPaymentReference = async (paymentReference: string): Promise<Donation | null> => {
  const donation = await donationRepository.findByPaymentReference(paymentReference);
  if (!donation) return null;
  if (donation.status === 'CONFIRMED') return donation;

  const transaction = await paystackClient.verify(paymentReference);

  if (transaction.reference !== paymentReference) {
    logger.error(
      { paymentReference, returned: transaction.reference },
      'Paystack reference mismatch.'
    );
    return donation;
  }

  if (transaction.status === 'failed') {
    await donationRepository.markFailed(donation.id);
    return donationRepository.findById(donation.id);
  }

  if (transaction.status !== 'success') {
    return donation; // still pending or abandoned, leave it as it is
  }

  const expectedKobo = toKobo(donation.amount.toNumber());

  if (transaction.currency !== 'NGN' || transaction.amount !== expectedKobo) {
    logger.error(
      {
        donationId: donation.id,
        expectedKobo,
        paidKobo: transaction.amount,
        currency: transaction.currency,
      },
      'Paystack amount mismatch.'
    );
    await donationRepository.flagForReview(
      donation.id,
      `Payment verified but the amount did not match. Expected ${expectedKobo} kobo NGN, Paystack reported ${transaction.amount} kobo ${transaction.currency}.`
    );
    return donationRepository.findById(donation.id);
  }

  const isFirstConfirmation = await donationRepository.markConfirmed(donation.id, {
    amountReceived: transaction.amount / 100,
    paystackTransactionId: String(transaction.id),
    paymentChannel: transaction.channel,
    paidAt: transaction.paid_at ? new Date(transaction.paid_at) : new Date(),
  });

  const confirmed = await donationRepository.findById(donation.id);

  if (isFirstConfirmation && confirmed) {
    void donationEmails.sendReceipt(confirmed);
    void donationEmails.sendStaffAlert(confirmed);
  }

  return confirmed;
};

const handlePaystackWebhook = async (
  rawBody: Buffer | undefined,
  signature: string | undefined
): Promise<void> => {
  if (!rawBody || !isValidPaystackSignature(rawBody, signature)) {
    throw ApiError.unauthorized('Invalid signature.');
  }

  let event: { event?: string; data?: { reference?: string } };
  try {
    event = JSON.parse(rawBody.toString('utf8')) as typeof event;
  } catch {
    return;
  }

  if (event.event !== 'charge.success') return;

  const reference = event.data?.reference;
  if (typeof reference !== 'string') return;

  await confirmByPaymentReference(reference);
};

// For the thank-you page. Returns the minimum and never any personal details.
const getPublicStatus = async (paymentReference: string) => {
  let donation = await donationRepository.findByPaymentReference(paymentReference);
  if (!donation) {
    throw ApiError.notFound('Donation not found.');
  }

  // Covers a late or missed webhook: ask Paystack directly.
  if (donation.status === 'PENDING_PAYMENT') {
    try {
      donation = (await confirmByPaymentReference(paymentReference)) ?? donation;
    } catch {
      // Leave it pending, the page will check again.
    }
  }

  const status = toPublicStatus(donation.status);

  return {
    status,
    ...(status === 'paid'
      ? {
          referenceNumber: donation.referenceNumber,
          amount: donation.amount.toNumber(),
          candidateCount: donation.candidateCount,
        }
      : {}),
  };
};

const getAll = async (
  query: ListDonationsQuery
): Promise<{ donations: unknown[]; meta: PaginationMeta }> => {
  const { donations, total } = await donationRepository.findMany(query);
  return { donations, meta: buildPaginationMeta(query.page, query.limit, total) };
};

const getSummary = async () => {
  const [groups, confirmed] = await Promise.all([
    donationRepository.countByStatus(),
    donationRepository.sumConfirmed(),
  ]);

  const byStatus = Object.fromEntries(groups.map((group) => [group.status, group._count._all]));
  const total = groups.reduce((sum, group) => sum + group._count._all, 0);

  return {
    total,
    byStatus,
    totalConfirmedAmount: confirmed._sum.amountReceived?.toString() ?? '0',
    candidatesSponsored: confirmed._sum.candidateCount ?? 0,
  };
};

const getById = async (id: string): Promise<Donation> => {
  const donation = await donationRepository.findById(id);
  if (!donation) {
    throw ApiError.notFound('Donation not found.');
  }
  return donation;
};

const updateNotes = async (id: string, adminNotes: string | null) => {
  await getById(id);
  return donationRepository.updateNotes(id, adminNotes);
};

// For a stuck payment: ask Paystack again.
const recheck = async (id: string): Promise<Donation> => {
  const donation = await getById(id);
  if (!donation.paymentReference) {
    throw ApiError.badRequest('This donation has no Paystack reference to check.');
  }
  return (await confirmByPaymentReference(donation.paymentReference)) ?? donation;
};

const resendReceipt = async (id: string): Promise<void> => {
  const donation = await getById(id);
  if (donation.status !== 'CONFIRMED') {
    throw ApiError.badRequest('Only paid donations have a receipt.');
  }
  await donationEmails.sendReceipt(donation);
};

const remove = async (id: string): Promise<void> => {
  await getById(id);
  await donationRepository.remove(id);
};

export const donationService = {
  checkout,
  handlePaystackWebhook,
  getPublicStatus,
  getAll,
  getSummary,
  getById,
  updateNotes,
  recheck,
  resendReceipt,
  remove,
};