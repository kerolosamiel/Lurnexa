const { z } = require('zod');

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(150).optional(),
    firstName: z.string().trim().min(1, 'First name is required').max(100).optional(),
    lastName: z.string().trim().min(1, 'Last name is required').max(100).optional(),
    email: z
      .string()
      .trim()
      .email('Valid email is required')
      .max(255)
      .transform((v) => v.toLowerCase()),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128)
      .regex(/[A-Za-z]/, 'Password must include at least one letter')
      .regex(/[0-9]/, 'Password must include at least one number'),
  })
  .refine((data) => Boolean(data.name) || (Boolean(data.firstName) && Boolean(data.lastName)), {
    message: 'Name or both firstName and lastName are required',
    path: ['name'],
  });

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Valid email is required')
    .max(255)
    .transform((v) => v.toLowerCase()),
  password: z.string().min(1, 'Password is required').max(128),
});

const refreshSchema = z
  .object({
    refreshToken: z.string().trim().min(1).optional(),
  })
  .optional()
  .default({});

const passwordField = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must not exceed 128 characters')
  .regex(/[A-Za-z]/, 'Password must contain at least one letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Valid email is required').max(255),
});

const resetPasswordSchema = z.object({
  token: z.string().trim().min(10, 'Reset token is required').max(512),
  password: passwordField,
});

module.exports = {
  registerSchema,
  loginSchema,
  refreshSchema,
  passwordField,
  forgotPasswordSchema,
  resetPasswordSchema,
};
