import { z } from 'zod';

export const INVESTMENT_STATUSES = [
  'RECEIVED',
  'UNDER_REVIEW',
  'KYC_COMPLETED',
  'AGREEMENT_EXECUTED',
  'PAYMENT_CONFIRMED',
  'APPROVED',
  'DECLINED',
] as const;

export const RETURN_FREQUENCIES = ['MONTHLY', 'QUARTERLY', 'BI_ANNUALLY', 'ANNUALLY'] as const;

export const IDENTIFICATION_TYPES = [
  'INTERNATIONAL_PASSPORT',
  'NIN',
  'DRIVERS_LICENCE',
  'VOTERS_CARD',
  'CORPORATE_DOCUMENTS',
] as const;

export const INVESTMENT_PURPOSES = [
  'FIXED_RETURN',
  'EDUCATIONAL_INFRASTRUCTURE',
  'DIGITAL_EDUCATION',
  'TECHNOLOGY_DEVELOPMENT',
  'FACILITY_EXPANSION',
  'OTHER',
] as const;

export const FUND_SOURCES = [
  'PERSONAL_SAVINGS',
  'BUSINESS_INCOME',
  'INVESTMENT_PROCEEDS',
  'SALARY',
  'CORPORATE_FUNDS',
  'OTHER',
] as const;

export const PAYMENT_METHODS = ['BANK_TRANSFER', 'OTHER'] as const;

export const INVESTOR_CATEGORIES = [
  'INDIVIDUAL',
  'BUSINESS',
  'INSTITUTION',
  'PARTNERSHIP',
  'OTHER',
] as const;

export const CORPORATE_CATEGORIES: readonly string[] = ['BUSINESS', 'INSTITUTION', 'PARTNERSHIP'];

const MAX_INVESTMENT_AMOUNT = 10_000_000_000;

const requiredText = (label: string, max = 200) =>
  z
    .string({ required_error: `${label} is required.` })
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `${label} must be at most ${max} characters.`);

const optionalText = (max = 200) =>
  z
    .string()
    .trim()
    .max(max, `Must be at most ${max} characters.`)
    .optional()
    .transform((value) => (value ? value : undefined));

const mustAccept = (message: string) =>
  z.literal(true, { errorMap: () => ({ message }) });

const selectOne = <T extends readonly [string, ...string[]]>(values: T, message: string) =>
  z.enum(values, { errorMap: () => ({ message }) });

const isAtLeast18 = (date: Date): boolean => {
  const adulthood = new Date(date);
  adulthood.setFullYear(adulthood.getFullYear() + 18);
  return adulthood <= new Date();
};

export const createInvestmentSchema = z
  .object({
    // 1. Investor information
    fullName: requiredText('Full name / registered business name'),
    dateOfBirth: z.coerce
      .date({ errorMap: () => ({ message: 'A valid date is required.' }) })
      .refine((date) => date <= new Date(), 'Date cannot be in the future.')
      .refine((date) => date.getFullYear() >= 1900, 'Enter a valid date.'),
    address: requiredText('Address', 500),
    phone: z
      .string({ required_error: 'Phone number is required.' })
      .trim()
      .regex(/^\+?[0-9\s-]{7,20}$/, 'Enter a valid phone number.'),
    email: z.string().trim().toLowerCase().email('A valid email is required.'),
    occupation: requiredText('Occupation / nature of business'),
    nationality: requiredText('Nationality', 100),
    stateOfResidence: requiredText('State of residence', 100),
    identificationType: selectOne(IDENTIFICATION_TYPES, 'Select an identification type.'),

    // 2. Investment information
    amount: z.coerce
      .number({ invalid_type_error: 'Amount must be a number.' })
      .positive('Amount must be greater than zero.')
      .max(MAX_INVESTMENT_AMOUNT, 'Amount is too large.'),
    amountInWords: requiredText('Amount in words', 300),
    returnFrequency: selectOne(RETURN_FREQUENCIES, 'Select a return frequency.'),
    durationMonths: z.coerce
      .number({ invalid_type_error: 'Duration is required.' })
      .int('Duration must be a whole number of months.')
      .min(1, 'Duration must be at least 1 month.')
      .max(120, 'Duration cannot exceed 120 months.'),
    withdrawalAcknowledged: mustAccept('You must acknowledge the capital withdrawal terms.'),

    // 3. Purpose
    purposes: z
      .array(z.enum(INVESTMENT_PURPOSES))
      .min(1, 'Select at least one purpose.')
      .max(INVESTMENT_PURPOSES.length),
    purposeOther: optionalText(),

    // 4. Source of funds
    fundSources: z
      .array(z.enum(FUND_SOURCES))
      .min(1, 'Select at least one source of funds.')
      .max(FUND_SOURCES.length),
    fundSourceOther: optionalText(),
    fundsLawfulConfirmed: mustAccept('You must confirm the funds are from lawful sources.'),

    // 5. Payment preference
    paymentMethod: selectOne(PAYMENT_METHODS, 'Select a payment method.'),
    paymentMethodOther: optionalText(),

    // 6. Investor category
    investorCategory: selectOne(INVESTOR_CATEGORIES, 'Select an investor category.'),
    investorCategoryOther: optionalText(),
    registeredName: optionalText(),
    rcNumber: optionalText(50),
    authorizedRepresentative: optionalText(),
    representativePosition: optionalText(100),

    // 7. Declaration
    infoAccurate: mustAccept('You must confirm the information is accurate.'),
    notAContractAcknowledged: mustAccept(
      'You must acknowledge this form is not an investment contract.'
    ),
    riskAcknowledged: mustAccept('You must acknowledge that investment involves risk.'),
    dataConsent: mustAccept('You must consent to JAARC processing your information.'),
    signatureName: requiredText('Investor name'),

    // Honeypot: hidden on the frontend, so real users leave it empty.
    website: z.string().max(200).optional(),
  })
  .superRefine((data, ctx) => {
    const requireWhen = (
      condition: boolean,
      value: string | undefined,
      path: string,
      message: string
    ): void => {
      if (condition && !value) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });
      }
    };

    requireWhen(
      data.purposes.includes('OTHER'),
      data.purposeOther,
      'purposeOther',
      'Please specify the other purpose.'
    );
    requireWhen(
      data.fundSources.includes('OTHER'),
      data.fundSourceOther,
      'fundSourceOther',
      'Please specify the other source of funds.'
    );
    requireWhen(
      data.paymentMethod === 'OTHER',
      data.paymentMethodOther,
      'paymentMethodOther',
      'Please specify the payment method.'
    );
    requireWhen(
      data.investorCategory === 'OTHER',
      data.investorCategoryOther,
      'investorCategoryOther',
      'Please specify the investor category.'
    );

    const isCorporate = CORPORATE_CATEGORIES.includes(data.investorCategory);
    requireWhen(isCorporate, data.registeredName, 'registeredName', 'Registered name is required.');
    requireWhen(
      data.investorCategory === 'BUSINESS',
      data.rcNumber,
      'rcNumber',
      'RC number is required for businesses.'
    );
    requireWhen(
      isCorporate,
      data.authorizedRepresentative,
      'authorizedRepresentative',
      'Authorized representative is required.'
    );
    requireWhen(
      isCorporate,
      data.representativePosition,
      'representativePosition',
      'Representative position is required.'
    );

    if (data.investorCategory === 'INDIVIDUAL' && !isAtLeast18(data.dateOfBirth)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['dateOfBirth'],
        message: 'Individual investors must be at least 18 years old.',
      });
    }
  });

export const listInvestmentsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(50).default(20),
  status: z.enum(INVESTMENT_STATUSES).optional(),
  search: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((value) => (value ? value : undefined)),
});

export const updateInvestmentSchema = z
  .object({
    status: z.enum(INVESTMENT_STATUSES).optional(),
    amountApproved: z.number().positive().max(MAX_INVESTMENT_AMOUNT).nullable().optional(),
    approvedPlan: z.enum(RETURN_FREQUENCIES).nullable().optional(),
    approvedTermMonths: z.number().int().min(1).max(120).nullable().optional(),
    approvedReturnRate: z.number().min(0).max(100).nullable().optional(),
    kycCompleted: z.boolean().optional(),
    agreementExecuted: z.boolean().optional(),
    paymentConfirmed: z.boolean().optional(),
    adminNotes: z.string().trim().max(5000).nullable().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update.',
  });

export const idParamSchema = z.object({
  id: z.string().trim().min(1),
});

export type CreateInvestmentInput = z.infer<typeof createInvestmentSchema>;
export type ListInvestmentsQuery = z.infer<typeof listInvestmentsQuerySchema>;
export type UpdateInvestmentInput = z.infer<typeof updateInvestmentSchema>;