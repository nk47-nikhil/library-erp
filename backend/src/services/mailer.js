import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const transporter = nodemailer.createTransport({
  host: env.smtp.host,
  port: env.smtp.port,
  secure: env.smtp.port === 465,
  connectionTimeout: 5000,
  greetingTimeout: 5000,
  socketTimeout: 7000,
  auth: {
    user: env.smtp.user,
    pass: env.smtp.pass,
  },
});

async function sendEmail({ to, subject, html }) {
  const brevoKey = process.env.BREVO_API_KEY;
  if (brevoKey) {
    const senderEmail = process.env.BREVO_SENDER_EMAIL || env.smtp.user;
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': brevoKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: 'LibraFlow', email: senderEmail },
        to: [{ email: to }],
        subject,
        htmlContent: html,
      }),
    });
    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Brevo error: ${errBody}`);
    }
    return;
  }

  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM || 'LibraFlow <onboarding@resend.dev>',
        to: [to],
        subject,
        html,
      }),
    });
    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Resend error: ${errBody}`);
    }
    return;
  }

  await transporter.sendMail({
    from: env.smtp.from,
    to,
    subject,
    html,
  });
}

export async function sendOtpEmail({ to, otp, libraryName }) {
  await sendEmail({
    to,
    subject: `${otp} is your LibraFlow verification code`,
    html: `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="margin: 0 0 8px; color: #1e1b4b;">Verify your email</h2>
        <p style="margin: 0 0 20px; color: #475569; font-size: 14px;">
          Use this 6-digit code to finish creating your account at <strong>${libraryName || 'LibraFlow'}</strong>:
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

export async function sendCustomEmail({ to, studentName, libraryName, subject, message }) {
  const safeHtml = message
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br/>');

  await sendEmail({
    to,
    subject,
    html: `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <p style="margin: 0 0 6px; font-size: 12px; font-weight: 700; color: #4f46e5; text-transform: uppercase;">
          ${libraryName || 'LibraFlow Reading Room'}
        </p>
        <h2 style="margin: 0 0 14px; color: #1e1b4b; font-size: 18px;">Hi ${studentName || 'Student'},</h2>
        <div style="color: #334155; font-size: 14px; line-height: 1.6;">
          ${safeHtml}
        </div>
        <p style="margin: 24px 0 0; padding-top: 14px; border-top: 1px solid #e2e8f0; color: #94a3b8; font-size: 12px;">
          Sent by ${libraryName || 'LibraFlow Reading Room'}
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
