import { z } from 'zod';
import {
  requiredText,
  optionalText,
  selectOne,
  emailSchema,
  phoneSchema,
  paginationQuery,
} from "../../utils/validation"

export const ORGANISATION_TYPES = [
  'COMPANY',
  'NGO',
  'GOVERNMENT',
  'EDUCATIONAL_INSTITUTION',
  'RELIGIOUS_ORGANISATION',
  'INDIVIDUAL',
  'OTHER',
] as const;

export const SUPPORT_TYPES = [
  'EQUIPMENT',
  'FACILITY_USE',
  'SPONSORSHIP',
  'TRAINING_COLLABORATION',
  'CSR',
  'OTHER',
] as const;

export const TRAINING_FOCUSES = ['ICT_CBT_EXAMS', 'TECH_SKILLS'] as const;

export const PARTNERSHIP_STATUSES = ['NEW', 'IN_DISCUSSION', 'AGREED', 'DECLINED'] as const;

const MAX_STUDENTS = 100_000;

export const createPartnershipSchema = z
  .object({
    organisationName: requiredText('Organisation name'),
    organisationType: selectOne(ORGANISATION_TYPES, 'Select an organisation type.'),
    organisationTypeOther: optionalText(),
    contactPerson: requiredText('Contact person'),
    contactRole: optionalText(100),
    email: emailSchema,
    phone: phoneSchema,
    website: z
      .string()
      .trim()
      .max(300)
      .optional()
      .transform((value) => (value ? value : undefined))
      .refine(
        (value) => value === undefined || /^https?:\/\/\S+\.\S+/.test(value),
        'Enter a valid website address, starting with http:// or https://.'
      ),
    supportTypes: z
      .array(z.enum(SUPPORT_TYPES))
      .min(1, 'Select at least one type of support.')
      .max(SUPPORT_TYPES.length),
    supportTypeOther: optionalText(),
    studentsToTrain: z.preprocess(
      (value) => (value === '' || value === null ? undefined : value),
      z.coerce
        .number({ invalid_type_error: 'Enter a number of students.' })
        .int('Enter a whole number.')
        .positive('Must be at least 1.')
        .max(MAX_STUDENTS, 'That number is too large.')
        .optional()
    ),
    trainingFocus: z.array(z.enum(TRAINING_FOCUSES)).max(TRAINING_FOCUSES.length).default([]),
    message: requiredText('Message', 3000),
    honeypot: z.string().max(200).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.organisationType === 'OTHER' && !data.organisationTypeOther) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['organisationTypeOther'],
        message: 'Please specify the organisation type.',
      });
    }
    if (data.supportTypes.includes('OTHER') && !data.supportTypeOther) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['supportTypeOther'],
        message: 'Please specify the other type of support.',
      });
    }
    if (data.supportTypes.includes('SPONSORSHIP')) {
      if (data.studentsToTrain === undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['studentsToTrain'],
          message: 'Enter how many students or youths you would like to train.',
        });
      }
      if (data.trainingFocus.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['trainingFocus'],
          message: 'Select what the training should focus on.',
        });
      }
    }
  });

export const listPartnershipsQuerySchema = z.object({
  ...paginationQuery,
  status: z.enum(PARTNERSHIP_STATUSES).optional(),
});

export const updatePartnershipSchema = z
  .object({
    status: z.enum(PARTNERSHIP_STATUSES).optional(),
    adminNotes: z.string().trim().max(5000).nullable().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update.',
  });

export { idParamSchema } from '../../utils/validation';

export type CreatePartnershipInput = z.infer<typeof createPartnershipSchema>;
export type ListPartnershipsQuery = z.infer<typeof listPartnershipsQuerySchema>;
export type UpdatePartnershipInput = z.infer<typeof updatePartnershipSchema>;