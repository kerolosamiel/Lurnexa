const { z } = require('zod');

const booleanOrStringBool = z.union([z.boolean(), z.enum(['true', 'false'])]);

const productImageInputSchema = z.object({
  imageUrl: z.string().trim().min(1, 'imageUrl is required').max(500),
  isPrimary: booleanOrStringBool.optional().default(false),
  displayOrder: z.coerce.number().int().min(0).optional().default(0),
});

const initialStockInputSchema = z.object({
  inventoryId: z.coerce.number().int().positive().optional(),
  quantityInStock: z.coerce.number().int().min(0, 'quantityInStock must be >= 0').optional(),
  reorderLevel: z.coerce.number().int().min(0, 'reorderLevel must be >= 0').optional(),
});

const createProductSchema = z.object({
  productName: z.string().trim().min(2, 'productName must be at least 2 characters').max(255),
  sku: z.string().trim().min(2, 'sku must be at least 2 characters').max(100),
  description: z.string().trim().max(4000).nullable().optional(),
  price: z.coerce.number().positive('price must be greater than 0'),
  isActive: booleanOrStringBool.optional().default(true),
  categoryId: z.coerce.number().int().positive('categoryId must be a positive integer'),
  brandId: z.coerce.number().int().positive('brandId must be a positive integer'),
  inventoryId: z.coerce.number().int().positive().optional(),
  quantityInStock: z.coerce.number().int().min(0).optional(),
  reorderLevel: z.coerce.number().int().min(0).optional(),
  initialStock: initialStockInputSchema.optional(),
  images: z.array(productImageInputSchema).max(20).optional(),
});

module.exports = {
  createProductSchema,
};
