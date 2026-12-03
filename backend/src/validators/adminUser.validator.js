const { z } = require('zod');

const listUsersQuerySchema = z.object({
  search: z.string().trim().max(150).optional(),
  q: z.string().trim().max(150).optional(),
  role: z.string().trim().max(100).optional(),
  isActive: z.union([z.boolean(), z.enum(['true', 'false'])]).optional(),
  active: z.union([z.boolean(), z.enum(['true', 'false'])]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
});

const createStaffUserSchema = z
  .object({
    firstName: z.string().trim().min(1, 'First name is required').max(100).optional(),
    lastName: z.string().trim().max(100).nullable().optional(),
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(200).optional(),
    email: z.string().trim().email('Invalid email address').max(255),
    role: z.enum(['StoreOwner', 'OrdersAdmin'], {
      errorMap: () => ({ message: 'Role must be either StoreOwner or OrdersAdmin' }),
    }),
  })
  .refine((val) => Boolean(val.firstName || val.name), {
    path: ['firstName'],
    message: 'Either firstName or name is required',
  });

const userIdParamSchema = z.object({
  id: z.coerce.number().int().positive('User ID must be a positive integer'),
});

const updateAdminUserSchema = z
  .object({
    firstName: z.string().trim().min(1, 'First name is required').max(100).optional(),
    lastName: z.string().trim().max(100).nullable().optional(),
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(200).optional(),
    email: z.string().trim().email('Invalid email address').max(255).optional(),
    role: z.enum(['Customer', 'StoreOwner', 'OrdersAdmin']).optional(),
  })
  .refine(
    (val) =>
      val.firstName !== undefined ||
      val.lastName !== undefined ||
      val.name !== undefined ||
      val.email !== undefined ||
      val.role !== undefined,
    {
      message: 'At least one field (firstName, lastName, name, email, or role) must be provided',
    }
  );

const updateUserStatusSchema = z
  .object({
    isActive: z.boolean().optional(),
    active: z.boolean().optional(),
    status: z.enum(['active', 'inactive']).optional(),
  })
  .refine(
    (val) => val.isActive !== undefined || val.active !== undefined || val.status !== undefined,
    {
      message: 'isActive (boolean) is required',
    }
  );

module.exports = {
  listUsersQuerySchema,
  createStaffUserSchema,
  userIdParamSchema,
  updateAdminUserSchema,
  updateUserStatusSchema,
};
