import { z } from 'zod';
import {
  requiredText,
  optionalText,
  emailSchema,
  optionalPhoneSchema,
  paginationQuery,
} from '../../utils/validation';
import {
  MAX_CANDIDATES_PER_DONATION,
  MAX_DONATION_NAIRA,
  MIN_CUSTOM_DONATION_NAIRA,
} from './donation.constants';

export const DONATION_STATUSES = [
  'PENDING_PAYMENT',
  'PENDING_VERIFICATION',
  'CONFIRMED',
  'NOT_FOUND',
  'FAILED',
] as const;

const donorFields = {
  donorName: requiredText('Name'),
  email: emailSchema,
  phone: optionalPhoneSchema,
  message: optionalText(500),
  turnstileToken: z.string().max(2048).optional(),
  website: z.string().max(200).optional(), // honeypot
};

// The amount for "candidates" is calculated on the server, never taken from the browser.
export const createCheckoutSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('CANDIDATES'),
    candidateCount: z.coerce
      .number({ invalid_type_error: 'Enter a number of candidates.' })
      .int('Enter a whole number.')
      .min(1, 'Sponsor at least one candidate.')
      .max(
        MAX_CANDIDATES_PER_DONATION,
        `You can sponsor up to ${MAX_CANDIDATES_PER_DONATION} candidates at once.`
      ),
    ...donorFields,
  }),
  z.object({
    type: z.literal('CUSTOM'),
    amount: z.coerce
      .number({ invalid_type_error: 'Enter an amount.' })
      .int('Enter a whole number of naira.')
      .min(
        MIN_CUSTOM_DONATION_NAIRA,
        `The minimum amount is ₦${MIN_CUSTOM_DONATION_NAIRA.toLocaleString('en-NG')}.`
      )
      .max(MAX_DONATION_NAIRA, 'That amount is too large for an online payment. Please contact us.'),
    ...donorFields,
  }),
]);

export const referenceParamSchema = z.object({
  reference: z
    .string()
    .trim()
    .min(10)
    .max(100)
    .regex(/^[A-Za-z0-9._=-]+$/, 'Invalid reference.'),
});

export const listDonationsQuerySchema = z.object({
  ...paginationQuery,
  status: z.enum(DONATION_STATUSES).optional(),
});

// Payment status comes from Paystack only. Staff can add notes, nothing else.
export const updateDonationSchema = z
  .object({
    adminNotes: z.string().trim().max(5000).nullable(),
  })
  .strict();

export { idParamSchema } from '../../utils/validation';

export type CheckoutInput = z.infer<typeof createCheckoutSchema>;
export type ListDonationsQuery = z.infer<typeof listDonationsQuerySchema>;
export type UpdateDonationInput = z.infer<typeof updateDonationSchema>;