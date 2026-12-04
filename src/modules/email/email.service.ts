import { Resend } from 'resend';
import { env } from '../../config/env';
import { logger } from '../../utils/logger';
import { escapeHtml } from '../../utils/escapeHtml';

const resend = new Resend(env.RESEND_API_KEY);

export interface ContactNotificationData {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  message: string;
  serviceName?: string | null;
}

export interface InvestmentNotificationData {
  id: string;
  referenceNumber: string;
  amount: number;
  investorCategory: string;
}

export interface DonationNotificationData {
  id: string;
  referenceNumber: string;
  amount: number;
  purpose: string;
}

export interface PartnershipNotificationData {
  id: string;
  referenceNumber: string;
  organisationName: string;
  supportTypes: string[];
  studentsToTrain?: number | null;
}

const formatNaira = (amount: number): string =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 2,
  }).format(amount);

const dashboardLink = (path: string): string | null =>
  env.ADMIN_APP_URL ? `${env.ADMIN_APP_URL.replace(/\/$/, '')}/admin/${path}` : null;

const linkHtml = (link: string | null): string =>
  link ? `<p><a href="${escapeHtml(link)}">Open in dashboard</a></p>` : '';

const send = async (
  payload: Parameters<typeof resend.emails.send>[0],
  context: string
): Promise<void> => {
  try {
    const { error } = await resend.emails.send(payload);
    if (error) {
      logger.error({ err: error }, `Failed to send ${context} email.`);
    }
  } catch (error) {
    // Notification failure must never fail the request itself.
    logger.error({ err: error }, `Failed to send ${context} email.`);
  }
};

const sendContactNotification = async (data: ContactNotificationData): Promise<void> => {
  const message = escapeHtml(data.message).replace(/\n/g, '<br />');

  await send(
    {
      from: env.MAIL_FROM,
      to: env.MAIL_TO,
      replyTo: data.email,
      subject: `New Enquiry: ${data.serviceName ?? 'General'}`,
      html: `
        <h2>New Contact Form Submission</h2>
        <p><strong>Name:</strong> ${escapeHtml(data.firstName)} ${escapeHtml(data.lastName)}</p>
        <p><strong>Email:</strong> ${escapeHtml(data.email)}</p>
        <p><strong>Phone:</strong> ${escapeHtml(data.phone ?? 'Not provided')}</p>
        <p><strong>Service:</strong> ${escapeHtml(data.serviceName ?? 'Not specified')}</p>
        <p><strong>Message:</strong></p>
        <p>${message}</p>
      `,
    },
    'contact notification'
  );
};

// The next three deliberately contain no personal details: staff view those in the dashboard.
const sendInvestmentNotification = async (data: InvestmentNotificationData): Promise<void> => {
  await send(
    {
      from: env.MAIL_FROM,
      to: env.MAIL_TO,
      subject: `New investment application: ${data.referenceNumber}`,
      html: `
        <h2>New Investment Application</h2>
        <p><strong>Reference:</strong> ${escapeHtml(data.referenceNumber)}</p>
        <p><strong>Proposed amount:</strong> ${escapeHtml(formatNaira(data.amount))}</p>
        <p><strong>Investor category:</strong> ${escapeHtml(data.investorCategory)}</p>
        <p>Applicant details are available in the admin dashboard.</p>
        ${linkHtml(dashboardLink(`investments/${encodeURIComponent(data.id)}`))}
      `,
    },
    'investment notification'
  );
};

const sendDonationNotification = async (data: DonationNotificationData): Promise<void> => {
  await send(
    {
      from: env.MAIL_FROM,
      to: env.MAIL_TO,
      subject: `New donation to verify: ${data.referenceNumber}`,
      html: `
        <h2>New Donation Form Submitted</h2>
        <p><strong>Reference:</strong> ${escapeHtml(data.referenceNumber)}</p>
        <p><strong>Pledged amount:</strong> ${escapeHtml(formatNaira(data.amount))}</p>
        <p><strong>Purpose:</strong> ${escapeHtml(data.purpose)}</p>
        <p>Check the bank statement for this reference, then confirm it in the dashboard.</p>
        ${linkHtml(dashboardLink(`donations/${encodeURIComponent(data.id)}`))}
      `,
    },
    'donation notification'
  );
};

const sendPartnershipNotification = async (data: PartnershipNotificationData): Promise<void> => {
  await send(
    {
      from: env.MAIL_FROM,
      to: env.MAIL_TO,
      subject: `New partnership enquiry: ${data.organisationName}`,
      html: `
        <h2>New Partnership Enquiry</h2>
        <p><strong>Reference:</strong> ${escapeHtml(data.referenceNumber)}</p>
        <p><strong>Organisation:</strong> ${escapeHtml(data.organisationName)}</p>
        <p><strong>Support offered:</strong> ${escapeHtml(data.supportTypes.join(', '))}</p>
        ${
          data.studentsToTrain
            ? `<p><strong>Students or youths to train:</strong> ${escapeHtml(String(data.studentsToTrain))}</p>`
            : ''
        }
        ${linkHtml(dashboardLink(`partnerships/${encodeURIComponent(data.id)}`))}
      `,
    },
    'partnership notification'
  );
};

export const emailService = {
  sendContactNotification,
  sendInvestmentNotification,
  sendDonationNotification,
  sendPartnershipNotification,
};