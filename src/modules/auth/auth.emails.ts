import { env } from '../../config/env';
import { escapeHtml } from '../../utils/escapeHtml';
import { sendMail } from '../email/mailer';

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super admin',
  FINANCE: 'Finance',
  EDITOR: 'Editor',
};

const adminBaseUrl = (): string => (env.ADMIN_APP_URL ?? env.SITE_URL).replace(/\/$/, '');

const wrap = (heading: string, body: string): string => `
  <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#1f2937">
    <div style="background:#0a6b46;color:#ffffff;padding:20px 24px;border-radius:12px 12px 0 0">
      <h2 style="margin:0">${escapeHtml(heading)}</h2>
    </div>
    <div style="border:1px solid #e5e7eb;border-top:0;padding:24px;border-radius:0 0 12px 12px">
      ${body}
    </div>
  </div>
`;

const button = (href: string, label: string): string => `
  <p style="margin:24px 0">
    <a href="${escapeHtml(href)}" style="background:#0a6b46;color:#ffffff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:600">${escapeHtml(label)}</a>
  </p>
`;

const sendInvite = async (data: {
  name: string;
  email: string;
  role: string;
  invitedBy: string;
  token: string;
}): Promise<void> => {
  const link = `${adminBaseUrl()}/admin/accept-invite?token=${encodeURIComponent(data.token)}`;
  const role = ROLE_LABELS[data.role] ?? data.role;

  await sendMail(
    {
      from: env.MAIL_FROM,
      to: data.email,
      subject: 'You have been invited to the JAARC admin dashboard',
      text: [
        `Hello ${data.name},`,
        '',
        `${data.invitedBy} has invited you to the JAARC admin dashboard as ${role}.`,
        'Set your password using this link. It works once and expires in 48 hours:',
        link,
        '',
        'If you were not expecting this, you can ignore this email.',
      ].join('\n'),
      html: wrap(
        'Welcome to JAARC',
        `
        <p>Hello ${escapeHtml(data.name)},</p>
        <p>${escapeHtml(data.invitedBy)} has invited you to the JAARC admin dashboard as <strong>${escapeHtml(role)}</strong>.</p>
        ${button(link, 'Set your password')}
        <p style="font-size:13px;color:#6b7280">This link works once and expires in 48 hours. If you were not expecting this invitation, you can ignore this email.</p>
      `
      ),
    },
    'admin invite'
  );
};

const sendPasswordReset = async (data: {
  name: string;
  email: string;
  token: string;
}): Promise<void> => {
  const link = `${adminBaseUrl()}/admin/reset-password?token=${encodeURIComponent(data.token)}`;

  await sendMail(
    {
      from: env.MAIL_FROM,
      to: data.email,
      subject: 'Reset your JAARC admin password',
      text: [
        `Hello ${data.name},`,
        '',
        'We received a request to reset your password. This link works once and expires in 1 hour:',
        link,
        '',
        'If you did not ask for this, ignore this email. Your password will not change.',
      ].join('\n'),
      html: wrap(
        'Reset your password',
        `
        <p>Hello ${escapeHtml(data.name)},</p>
        <p>We received a request to reset your password.</p>
        ${button(link, 'Choose a new password')}
        <p style="font-size:13px;color:#6b7280">This link works once and expires in 1 hour. If you did not ask for this, ignore this email and your password will not change.</p>
      `
      ),
    },
    'password reset'
  );
};

export const authEmails = { sendInvite, sendPasswordReset };