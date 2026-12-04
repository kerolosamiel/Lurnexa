const { z } = require('zod');

const booleanOrStringBool = z.union([z.boolean(), z.enum(['true', 'false'])]);

const brandIdParamSchema = z.object({
  id: z.coerce.number().int().positive('Brand ID must be a positive integer'),
});

const createBrandSchema = z
  .object({
    brandName: z.string().trim().min(2, 'Brand name is required').max(150).optional(),
    name: z.string().trim().min(2, 'Brand name is required').max(150).optional(),
    description: z.string().trim().max(1000).nullable().optional(),
    logoUrl: z.string().trim().max(500).nullable().optional(),
    imageUrl: z.string().trim().max(500).nullable().optional(),
    isActive: booleanOrStringBool.optional(),
    active: booleanOrStringBool.optional(),
  })
  .refine((val) => Boolean(val.brandName || val.name), {
    path: ['brandName'],
    message: 'Brand name is required',
  });

const updateBrandSchema = z
  .object({
    brandName: z
      .string()
      .trim()
      .min(2, 'Brand name must be at least 2 characters')
      .max(150)
      .optional(),
    name: z.string().trim().min(2, 'Brand name must be at least 2 characters').max(150).optional(),
    description: z.string().trim().max(1000).nullable().optional(),
    logoUrl: z.string().trim().max(500).nullable().optional(),
    imageUrl: z.string().trim().max(500).nullable().optional(),
    isActive: booleanOrStringBool.optional(),
    active: booleanOrStringBool.optional(),
  })
  .refine(
    (val) =>
      val.brandName !== undefined ||
      val.name !== undefined ||
      val.description !== undefined ||
      val.logoUrl !== undefined ||
      val.imageUrl !== undefined ||
      val.isActive !== undefined ||
      val.active !== undefined,
    {
      message: 'At least one field must be provided for update',
    }
  );

module.exports = {
  brandIdParamSchema,
  createBrandSchema,
  updateBrandSchema,
};
