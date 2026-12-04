const { z } = require('zod');

const listRolesQuerySchema = z.object({
  scope: z.enum(['staff', 'all']).optional(),
  includeCustomer: z.union([z.boolean(), z.enum(['true', 'false'])]).optional(),
});

module.exports = {
  listRolesQuerySchema,
};
