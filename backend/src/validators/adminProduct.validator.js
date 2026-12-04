const { z } = require('zod');

const booleanOrStringBool = z.union([z.boolean(), z.enum(['true', 'false'])]);

const listAdminProductsQuerySchema = z
  .object({
    category: z.string().trim().max(200).optional(),
    brand: z.string().trim().max(200).optional(),
    active: booleanOrStringBool.optional(),
    isActive: booleanOrStringBool.optional(),
    lowStock: booleanOrStringBool.optional(),
    low_stock: booleanOrStringBool.optional(),
    q: z.string().trim().max(200).optional(),
    search: z.string().trim().max(200).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    pageSize: z.coerce.number().int().min(1).max(100).optional(),
  })
  .transform((data) => ({
    category: data.category,
    brand: data.brand,
    active: data.active !== undefined ? data.active : data.isActive,
    lowStock: data.lowStock !== undefined ? data.lowStock : data.low_stock,
    q: data.q !== undefined ? data.q : data.search,
    page: data.page,
    limit: data.limit ?? data.pageSize ?? 20,
  }));

module.exports = {
  listAdminProductsQuerySchema,
};
