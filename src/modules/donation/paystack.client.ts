import { createHmac, timingSafeEqual } from 'crypto';
import { env } from '../../config/env';
import { ApiError } from '../../utils/ApiError';
import { logger } from '../../utils/logger';

const PAYSTACK_BASE_URL = 'https://api.paystack.co';
const REQUEST_TIMEOUT_MS = 15_000;

interface PaystackEnvelope<T> {
  status: boolean;
  message: string;
  data: T;
}

export interface PaystackInitializeInput {
  email: string;
  amount: number; // in kobo
  currency: 'NGN';
  reference: string;
  callback_url: string;
  metadata: Record<string, unknown>;
}

export interface PaystackInitializeData {
  authorization_url: string;
  access_code: string;
  reference: string;
}

export interface PaystackVerifyData {
  id: number;
  status: string;
  reference: string;
  amount: number; // in kobo
  currency: string;
  channel: string | null;
  paid_at: string | null;
}

const call = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
  let response: Response;
  try {
    response = await fetch(`${PAYSTACK_BASE_URL}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    logger.error({ err: error }, 'Could not reach Paystack.');
    throw ApiError.internal('The payment provider could not be reached.');
  }

  const body = (await response.json().catch(() => null)) as PaystackEnvelope<T> | null;

  if (!response.ok || !body?.status) {
    logger.error(
      { httpStatus: response.status, message: body?.message },
      'Paystack returned an error.'
    );
    throw ApiError.internal('The payment provider rejected the request.');
  }

  return body.data;
};

export const paystackClient = {
  initialize: (input: PaystackInitializeInput) =>
    call<PaystackInitializeData>('/transaction/initialize', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  verify: (reference: string) =>
    call<PaystackVerifyData>(`/transaction/verify/${encodeURIComponent(reference)}`),
};

// Paystack signs the raw request body with HMAC-SHA512 using the secret key.
export const isValidPaystackSignature = (
  rawBody: Buffer,
  signature: string | undefined
): boolean => {
  if (!signature) return false;

  const expected = createHmac('sha512', env.PAYSTACK_SECRET_KEY).update(rawBody).digest();
  const received = Buffer.from(signature, 'hex');

  return expected.length === received.length && timingSafeEqual(expected, received);
};