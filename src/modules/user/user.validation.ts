import { z } from 'zod';
import { requiredText, emailSchema, selectOne } from '../../utils/validation';

export const ROLES = ['SUPER_ADMIN', 'FINANCE', 'EDITOR'] as const;

export const inviteUserSchema = z.object({
  name: requiredText('Name', 100),
  email: emailSchema,
  role: selectOne(ROLES, 'Select a role.'),
});

export const updateUserSchema = z
  .object({
    role: z.enum(ROLES).optional(),
    status: z.enum(['ACTIVE', 'DISABLED']).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update.',
  });

export { idParamSchema } from '../../utils/validation';

export type InviteUserInput = z.infer<typeof inviteUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;