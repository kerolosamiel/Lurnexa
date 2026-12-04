const { z } = require('zod');

const categorySlugParamSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1, 'Category slug or identifier is required')
    .max(150, 'Category slug is too long')
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/i, 'Invalid category slug format'),
});

module.exports = {
  categorySlugParamSchema,
};
