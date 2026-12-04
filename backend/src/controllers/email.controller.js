const { asyncHandler } = require('../utils');
const { previewEmailSchema } = require('../validators/email.validator');
const { sendEmail, getPreviewEmails } = require('../services/email.service');
const { escapeHtml } = require('../templates/emailLayout');

function ensurePreviewAllowedInEnv() {
  if (process.env.NODE_ENV === 'production') {
    const err = new Error('Email preview is disabled in production');
    err.statusCode = 404;
    throw err;
  }
}

const getPreviews = asyncHandler(async (req, res) => {
  ensurePreviewAllowedInEnv();

  const items = getPreviewEmails();
  if (req.query.format === 'html') {
    const latestHtml =
      items[0]?.html ||
      '<p style="font-family: Arial, sans-serif;">No email previews available yet.</p>';
    return res.status(200).type('html').send(latestHtml);
  }

  return res.status(200).json({
    success: true,
    data: { previews: items, latest: items[0] || null },
    message: 'Email previews fetched successfully',
    errors: null,
  });
});

const createPreview = asyncHandler(async (req, res) => {
  ensurePreviewAllowedInEnv();

  const parsed = previewEmailSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const { to, subject, heading, message, ctaLabel, ctaUrl } = parsed.data;
  const result = await sendEmail({
    to,
    subject,
    heading,
    bodyHtml: `<p>${escapeHtml(message)}</p>`,
    ctaLabel,
    ctaUrl,
  });

  return res.status(200).json({
    success: true,
    data: {
      id: result.id,
      mode: result.mode,
      previewHtml: result.previewHtml,
    },
    message: 'Email preview rendered successfully',
    errors: null,
  });
});

module.exports = {
  getPreviews,
  createPreview,
};
