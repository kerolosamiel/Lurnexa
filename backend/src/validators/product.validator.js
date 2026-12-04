const { z } = require('zod');

const booleanOrStringBool = z.union([z.boolean(), z.enum(['true', 'false'])]);

const productIdParamSchema = z.object({
  id: z.coerce.number().int().positive('Product ID must be a positive integer'),
});

const relatedProductsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(20).default(8),
});

const listProductsQuerySchema = z
  .object({
    category: z.string().trim().max(200).optional(),
    brand: z.string().trim().max(200).optional(),
    minPrice: z.coerce.number().min(0, 'minPrice must be >= 0').optional(),
    maxPrice: z.coerce.number().min(0, 'maxPrice must be >= 0').optional(),
    inStock: booleanOrStringBool.optional(),
    q: z.string().trim().max(200).optional(),
    sort: z.enum(['price_asc', 'price_desc', 'newest', 'name']).optional().default('newest'),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .refine(
    (data) =>
      data.minPrice === undefined || data.maxPrice === undefined || data.minPrice <= data.maxPrice,
    {
      path: ['minPrice'],
      message: 'minPrice cannot be greater than maxPrice',
    }
  );

const homeProductsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(20).default(8),
});

module.exports = {
  productIdParamSchema,
  relatedProductsQuerySchema,
  listProductsQuerySchema,
  homeProductsQuerySchema,
};
