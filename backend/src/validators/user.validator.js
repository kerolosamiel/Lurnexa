const { z } = require('zod');

const newPasswordSchema = z
  .string()
  .min(8, 'New password must be at least 8 characters')
  .max(128, 'New password must not exceed 128 characters')
  .regex(/[A-Za-z]/, 'New password must contain at least one letter')
  .regex(/[0-9]/, 'New password must contain at least one number');

const updateProfileSchema = z
  .object({
    firstName: z.string().trim().min(1, 'First name is required').max(100).optional(),
    lastName: z.string().trim().max(100).nullable().optional(),
    email: z.string().trim().email('Invalid email address').max(255).optional(),
    name: z.string().trim().min(1, 'Name cannot be empty').max(200).optional(),
  })
  .refine(
    (val) =>
      val.firstName !== undefined ||
      val.lastName !== undefined ||
      val.email !== undefined ||
      val.name !== undefined,
    {
      message: 'At least one profile field (firstName, lastName, email, or name) is required',
    }
  );

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required').max(128),
    newPassword: newPasswordSchema,
  })
  .refine((val) => val.currentPassword !== val.newPassword, {
    path: ['newPassword'],
    message: 'New password must be different from current password',
  });

module.exports = {
  updateProfileSchema,
  changePasswordSchema,
};
