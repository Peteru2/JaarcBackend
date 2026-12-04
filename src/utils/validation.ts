import { z } from 'zod';

export const MAX_AMOUNT = 10_000_000_000;

export const requiredText = (label: string, max = 200) =>
  z
    .string({ required_error: `${label} is required.` })
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `${label} must be at most ${max} characters.`);

export const optionalText = (max = 200) =>
  z
    .string()
    .trim()
    .max(max, `Must be at most ${max} characters.`)
    .optional()
    .transform((value) => (value ? value : undefined));

export const mustAccept = (message: string) =>
  z.literal(true, { errorMap: () => ({ message }) });

export const selectOne = <T extends readonly [string, ...string[]]>(values: T, message: string) =>
  z.enum(values, { errorMap: () => ({ message }) });

export const emailSchema = z.string().trim().toLowerCase().email('A valid email is required.');

const PHONE_REGEX = /^\+?[0-9\s-]{7,20}$/;

export const phoneSchema = z
  .string({ required_error: 'Phone number is required.' })
  .trim()
  .regex(PHONE_REGEX, 'Enter a valid phone number.');

export const optionalPhoneSchema = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : undefined))
  .refine((value) => value === undefined || PHONE_REGEX.test(value), 'Enter a valid phone number.');

export const optionalPastDate = z.preprocess(
  (value) => (value === '' || value === null ? undefined : value),
  z.coerce
    .date({ errorMap: () => ({ message: 'A valid date is required.' }) })
    .refine((date) => date <= new Date(), 'Date cannot be in the future.')
    .optional()
);

export const paginationQuery = {
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(50).default(20),
  search: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((value) => (value ? value : undefined)),
};

export const idParamSchema = z.object({
  id: z.string().trim().min(1),
});