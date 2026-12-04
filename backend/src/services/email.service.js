const { Resend } = require('resend');
const { renderBaseEmailLayout, escapeHtml } = require('../templates/emailLayout');

const previewEmails = [];
const MAX_PREVIEW_EMAILS = 50;

function getMailConfig() {
  return {
    apiKey: process.env.RESEND_API_KEY || '',
    from: process.env.MAIL_FROM || 'Lurnexa <onboarding@resend.dev>',
    nodeEnv: process.env.NODE_ENV || 'development',
  };
}

function createResendClient(apiKey) {
  if (!apiKey) return null;
  return new Resend(apiKey);
}

function recordPreview(entry) {
  previewEmails.unshift(entry);
  if (previewEmails.length > MAX_PREVIEW_EMAILS) {
    previewEmails.length = MAX_PREVIEW_EMAILS;
  }
}

function getPreviewEmails() {
  return [...previewEmails];
}

function clearPreviewEmails() {
  previewEmails.length = 0;
}

async function sendEmail({
  to,
  subject,
  heading,
  bodyHtml,
  text,
  ctaLabel,
  ctaUrl,
  forceFailure = false,
}) {
  if (forceFailure) {
    const sendErr = new Error('Failed to deliver email');
    sendErr.statusCode = 502;
    throw sendErr;
  }

  const html = renderBaseEmailLayout({
    title: subject,
    heading: heading || subject,
    bodyHtml,
    ctaLabel,
    ctaUrl,
  });

  const plainText =
    text ||
    String(bodyHtml || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const { apiKey, from, nodeEnv } = getMailConfig();
  const timestamp = new Date().toISOString();

  if (!apiKey || nodeEnv === 'test') {
    const previewItem = {
      id: `preview_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      mode: 'sandbox-preview',
      from,
      to,
      subject,
      text: plainText,
      html,
      createdAt: timestamp,
    };
    recordPreview(previewItem);

    return {
      id: previewItem.id,
      mode: 'sandbox-preview',
      delivered: false,
      previewHtml: html,
      preview: previewItem,
    };
  }

  const resend = createResendClient(apiKey);
  const { data, error } = await resend.emails.send({
    from,
    to: Array.isArray(to) ? to : [to],
    subject,
    html,
    text: plainText,
  });

  if (error) {
    const providerErr = new Error(error.message || 'Email provider error');
    providerErr.statusCode = 502;
    throw providerErr;
  }

  const record = {
    id: data?.id || `resend_${Date.now()}`,
    mode: 'resend',
    from,
    to,
    subject,
    html,
    createdAt: timestamp,
  };
  recordPreview(record);

  return {
    id: record.id,
    mode: 'resend',
    delivered: true,
    previewHtml: html,
  };
}

async function sendWelcomeEmail({ to, name }) {
  const safeName = escapeHtml(name || 'Valued Customer');
  return sendEmail({
    to,
    subject: 'Welcome to Lurnexa',
    heading: 'Account Created',
    bodyHtml: `<p>Hello <strong>${safeName}</strong>,</p><p>Your Lurnexa account is ready. You can now browse dental supplies and manage your orders.</p>`,
  });
}

module.exports = {
  sendEmail,
  sendWelcomeEmail,
  getPreviewEmails,
  clearPreviewEmails,
  renderBaseEmailLayout,
};
