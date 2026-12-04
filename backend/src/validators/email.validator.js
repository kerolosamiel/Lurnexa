const { z } = require('zod');

const previewEmailSchema = z.object({
  to: z.string().trim().email('Valid recipient email is required'),
  subject: z.string().trim().min(2, 'Subject is required').max(200),
  heading: z.string().trim().max(200).optional(),
  message: z.string().trim().min(2, 'Message is required').max(5000),
  ctaLabel: z.string().trim().max(80).optional(),
  ctaUrl: z.string().trim().url('Valid CTA URL is required').optional(),
});

module.exports = {
  previewEmailSchema,
};
