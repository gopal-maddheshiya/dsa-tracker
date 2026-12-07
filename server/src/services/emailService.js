/**
 * Transactional Email Service
 * Supports Resend HTTPS API (recommended on Render/serverless) and SMTP via Nodemailer.
 */

const nodemailer = require('nodemailer');

const EMAIL_TIMEOUT_MS = 7000;

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getEmailProviderConfig() {
  const resendApiKey = (process.env.RESEND_API_KEY || '').trim();
  const smtpHost = (process.env.SMTP_HOST || '').trim();
  const smtpUser = (process.env.SMTP_USER || '').trim();
  const smtpPass = process.env.SMTP_PASS || '';
  const smtpPort = parseInt(process.env.SMTP_PORT || '587', 10);
  const smtpSecure =
    process.env.SMTP_SECURE === 'true' ||
    (process.env.SMTP_SECURE !== 'false' && smtpPort === 465);

  const emailFrom =
    (process.env.EMAIL_FROM || '').trim() ||
    (smtpUser ? `DSA Tracker <${smtpUser}>` : 'DSA Tracker <onboarding@resend.dev>');

  const hasResend = Boolean(resendApiKey);
  const hasSmtp = Boolean(smtpHost && smtpUser && smtpPass);

  return {
    hasResend,
    hasSmtp,
    resendApiKey,
    smtpHost,
    smtpUser,
    smtpPass,
    smtpPort: Number.isFinite(smtpPort) ? smtpPort : 587,
    smtpSecure,
    emailFrom,
  };
}

function isEmailConfigured() {
  const cfg = getEmailProviderConfig();
  return cfg.hasResend || cfg.hasSmtp;
}

function buildResetEmailContent({ userName, resetUrl }) {
  const safeName = (userName || 'there').trim();
  const htmlSafeName = escapeHtml(safeName);
  const htmlSafeUrl = escapeHtml(resetUrl);

  const subject = 'Reset your DSA Tracker password';
  const text = [
    `Hi ${safeName},`,
    '',
    'We received a request to reset your DSA Tracker account password.',
    'Open the link below within 1 hour to set a new password:',
    resetUrl,
    '',
    'If you did not request this reset, you can safely ignore this email.',
  ].join('\n');

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #18181b; background: #ffffff;">
      <h2 style="margin: 0 0 12px; font-size: 20px; color: #09090b;">Reset your DSA Tracker password</h2>
      <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #3f3f46;">
        Hi ${htmlSafeName},
      </p>
      <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.6; color: #3f3f46;">
        We received a request to reset your password. Click the button below within <strong>1 hour</strong> to create a new password:
      </p>
      <p style="margin: 0 0 24px;">
        <a href="${htmlSafeUrl}" style="display: inline-block; padding: 12px 22px; background-color: #d96b1f; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; border-radius: 8px;">
          Reset Password
        </a>
      </p>
      <p style="margin: 0 0 8px; font-size: 12px; color: #71717a;">
        Or copy and paste this URL into your browser:
      </p>
      <p style="margin: 0 0 20px; font-size: 12px; word-break: break-all; color: #52525b;">
        ${htmlSafeUrl}
      </p>
      <hr style="border: none; border-top: 1px solid #e4e4e7; margin: 20px 0;" />
      <p style="margin: 0; font-size: 12px; color: #71717a;">
        If you didn't request this, you can safely ignore this email.
      </p>
    </div>
  `.trim();

  return { subject, text, html };
}

async function sendViaResend({ apiKey, from, to, subject, text, html }) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), EMAIL_TIMEOUT_MS);
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject,
        text,
        html,
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new Error(`Resend email delivery failed (${res.status}): ${errBody.slice(0, 180)}`);
    }
    return { provider: 'resend' };
  } finally {
    clearTimeout(timeoutId);
  }
}

async function sendViaSmtp({ cfg, to, subject, text, html }) {
  const transporter = nodemailer.createTransport({
    host: cfg.smtpHost,
    port: cfg.smtpPort,
    secure: cfg.smtpSecure,
    auth: {
      user: cfg.smtpUser,
      pass: cfg.smtpPass,
    },
    connectionTimeout: EMAIL_TIMEOUT_MS,
    greetingTimeout: EMAIL_TIMEOUT_MS,
    socketTimeout: EMAIL_TIMEOUT_MS,
  });

  await transporter.sendMail({
    from: cfg.emailFrom,
    to,
    subject,
    text,
    html,
  });

  return { provider: 'smtp' };
}

/**
 * Sends a password reset email via configured provider (Resend or SMTP).
 */
async function sendPasswordResetEmail({ toEmail, userName, resetUrl }, options = {}) {
  const { subject, text, html } = buildResetEmailContent({ userName, resetUrl });

  if (typeof options.sender === 'function') {
    return await options.sender({ toEmail, subject, text, html, resetUrl });
  }

  const cfg = getEmailProviderConfig();
  if (cfg.hasResend) {
    return await sendViaResend({
      apiKey: cfg.resendApiKey,
      from: cfg.emailFrom,
      to: toEmail,
      subject,
      text,
      html,
    });
  }

  if (cfg.hasSmtp) {
    return await sendViaSmtp({
      cfg,
      to: toEmail,
      subject,
      text,
      html,
    });
  }

  const err = new Error('No transactional email provider is configured.');
  err.code = 'EMAIL_NOT_CONFIGURED';
  err.statusCode = 503;
  throw err;
}

module.exports = {
  isEmailConfigured,
  getEmailProviderConfig,
  sendPasswordResetEmail,
  buildResetEmailContent,
};
