import { Resend } from 'resend';
import { env } from '../../config/env';
import { logger } from '../../utils/logger';

const resend = new Resend(env.RESEND_API_KEY);

export const sendMail = async (
  payload: Parameters<typeof resend.emails.send>[0],
  context: string
): Promise<void> => {
  try {
    const { error } = await resend.emails.send(payload);
    if (error) {
      logger.error({ err: error }, `Failed to send ${context} email.`);
    }
  } catch (error) {
    logger.error({ err: error }, `Failed to send ${context} email.`);
  }
};