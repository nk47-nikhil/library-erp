import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const transporter = nodemailer.createTransport({
  host: env.smtp.host,
  port: env.smtp.port,
  secure: env.smtp.port === 465,
  auth: {
    user: env.smtp.user,
    pass: env.smtp.pass,
  },
});

export async function sendOtpEmail({ to, otp, libraryName }) {
  await transporter.sendMail({
    from: env.smtp.from,
    to,
    subject: `${otp} is your LibraryERP verification code`,
    html: `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="margin: 0 0 8px; color: #1e1b4b;">Verify your email</h2>
        <p style="margin: 0 0 20px; color: #475569; font-size: 14px;">
          Use this 6-digit code to finish creating <strong>${libraryName || 'your library'}</strong> on LibraryERP:
        </p>
        <div style="background: #eef2ff; color: #312e81; font-size: 28px; font-weight: 700; letter-spacing: 6px; text-align: center; padding: 14px; border-radius: 10px;">
          ${otp}
        </div>
        <p style="margin: 20px 0 0; color: #94a3b8; font-size: 12px;">
          This code expires in 10 minutes. If you didn't request this, you can safely ignore this email.
        </p>
      </div>
    `,
  });
}

export async function sendBillingReminderEmail({ to, ownerName, libraryName, plan, dueDate }) {
  const formattedDate = dueDate
    ? new Date(dueDate).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : 'soon';

  await transporter.sendMail({
    from: env.smtp.from,
    to,
    subject: `Subscription Renewal Reminder — ${libraryName} (LibraFlow)`,
    html: `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="margin: 0 0 8px; color: #1e1b4b;">Subscription Renewal Reminder</h2>
        <p style="margin: 0 0 16px; color: #475569; font-size: 14px;">
          Hi ${ownerName || 'Library Admin'},
        </p>
        <p style="margin: 0 0 16px; color: #475569; font-size: 14px;">
          This is a friendly reminder that your <strong>${libraryName}</strong> account on the
          <strong style="text-transform: uppercase;">${plan}</strong> plan has its next payment / renewal due on
          <strong>${formattedDate}</strong>.
        </p>
        <p style="margin: 0; color: #64748b; font-size: 13px;">
          Please complete your renewal to ensure uninterrupted access for your staff and students.
        </p>
      </div>
    `,
  });
}
