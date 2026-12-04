import { Resend } from 'resend';
import type { Donation } from '../../generated/prisma/client';
import { env } from '../../config/env';
import { logger } from '../../utils/logger';
import { escapeHtml } from '../../utils/escapeHtml';

const resend = new Resend(env.RESEND_API_KEY);

const formatNaira = (amount: number): string =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 2,
  }).format(amount);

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
    logger.error({ err: error }, `Failed to send ${context} email.`);
  }
};

const candidatesLine = (donation: Donation): string =>
  donation.candidateCount
    ? `This supports ${donation.candidateCount} candidate${donation.candidateCount === 1 ? '' : 's'}.`
    : '';

const sendReceipt = async (donation: Donation): Promise<void> => {
  const firstName = donation.donorName.trim().split(/\s+/)[0] ?? 'friend';
  const amount = formatNaira(donation.amount.toNumber());
  const date = (donation.paidAt ?? new Date()).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const candidates = candidatesLine(donation);

  await send(
    {
      from: env.MAIL_FROM,
      to: donation.email,
      replyTo: env.MAIL_TO,
      subject: `Thank you for supporting JAARC (${donation.referenceNumber})`,
      text: [
        `Dear ${firstName},`,
        '',
        `Thank you for your gift of ${amount} to JAARC's Inspire a Child initiative.`,
        candidates,
        '',
        `Receipt reference: ${donation.referenceNumber}`,
        `Date: ${date}`,
        '',
        'If you did not make this donation, please reply to this email.',
        '',
        'JAARC, Ogbomoso',
      ].join('\n'),
      html: `
        <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#1f2937">
          <div style="background:#0a6b46;color:#ffffff;padding:20px 24px;border-radius:12px 12px 0 0">
            <h2 style="margin:0">Thank you, ${escapeHtml(firstName)}</h2>
          </div>
          <div style="border:1px solid #e5e7eb;border-top:0;padding:24px;border-radius:0 0 12px 12px">
            <p>Your gift of <strong>${escapeHtml(amount)}</strong> to JAARC's Inspire a Child initiative has been received.</p>
            ${candidates ? `<p>${escapeHtml(candidates)}</p>` : ''}
            <p style="margin:16px 0 4px"><strong>Receipt reference:</strong> ${escapeHtml(donation.referenceNumber)}</p>
            <p style="margin:0 0 16px"><strong>Date:</strong> ${escapeHtml(date)}</p>
            <p style="font-size:13px;color:#6b7280">If you did not make this donation, please reply to this email.</p>
          </div>
        </div>
      `,
    },
    'donation receipt'
  );
};

// Staff alert: no personal details, those are in the dashboard.
const sendStaffAlert = async (donation: Donation): Promise<void> => {
  const base = env.ADMIN_APP_URL?.replace(/\/$/, '');
  const link = base ? `${base}/admin/donations/${encodeURIComponent(donation.id)}` : null;

  await send(
    {
      from: env.MAIL_FROM,
      to: env.MAIL_TO,
      subject: `Donation received: ${donation.referenceNumber}`,
      html: `
        <h2>Donation received</h2>
        <p><strong>Reference:</strong> ${escapeHtml(donation.referenceNumber)}</p>
        <p><strong>Amount:</strong> ${escapeHtml(formatNaira(donation.amount.toNumber()))}</p>
        ${donation.candidateCount ? `<p><strong>Candidates:</strong> ${donation.candidateCount}</p>` : ''}
        ${link ? `<p><a href="${escapeHtml(link)}">Open in dashboard</a></p>` : ''}
      `,
    },
    'donation staff alert'
  );
};

export const donationEmails = { sendReceipt, sendStaffAlert };