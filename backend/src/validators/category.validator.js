const { z } = require('zod');

const booleanOrStringBool = z.union([z.boolean(), z.enum(['true', 'false'])]);

const categorySlugParamSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1, 'Category slug or identifier is required')
    .max(150, 'Category slug is too long')
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/i, 'Invalid category slug format'),
});

const categoryIdParamSchema = z.object({
  id: z.coerce.number().int().positive('Category ID must be a positive integer'),
});

const listAdminCategoriesQuerySchema = z.object({
  search: z.string().trim().max(150).optional(),
  q: z.string().trim().max(150).optional(),
  isActive: booleanOrStringBool.optional(),
  active: booleanOrStringBool.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const createAdminCategorySchema = z
  .object({
    categoryName: z.string().trim().min(2, 'Category name is required').max(150).optional(),
    name: z.string().trim().min(2, 'Category name is required').max(150).optional(),
    description: z.string().trim().max(1000).nullable().optional(),
    imageUrl: z.string().trim().max(500).nullable().optional(),
    image: z.string().trim().max(500).nullable().optional(),
    isActive: booleanOrStringBool.optional(),
    active: booleanOrStringBool.optional(),
  })
  .refine((val) => Boolean(val.categoryName || val.name), {
    path: ['categoryName'],
    message: 'Category name is required',
  });

const updateAdminCategorySchema = z
  .object({
    categoryName: z
      .string()
      .trim()
      .min(2, 'Category name must be at least 2 characters')
      .max(150)
      .optional(),
    name: z
      .string()
      .trim()
      .min(2, 'Category name must be at least 2 characters')
      .max(150)
      .optional(),
    description: z.string().trim().max(1000).nullable().optional(),
    imageUrl: z.string().trim().max(500).nullable().optional(),
    image: z.string().trim().max(500).nullable().optional(),
    isActive: booleanOrStringBool.optional(),
    active: booleanOrStringBool.optional(),
  })
  .refine(
    (val) =>
      val.categoryName !== undefined ||
      val.name !== undefined ||
      val.description !== undefined ||
      val.imageUrl !== undefined ||
      val.image !== undefined ||
      val.isActive !== undefined ||
      val.active !== undefined,
    {
      message: 'At least one field must be provided for update',
    }
  );

module.exports = {
  categorySlugParamSchema,
  categoryIdParamSchema,
  listAdminCategoriesQuerySchema,
  createAdminCategorySchema,
  updateAdminCategorySchema,
};
