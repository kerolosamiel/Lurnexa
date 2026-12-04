const { asyncHandler } = require('../utils');
const { listRolesQuerySchema } = require('../validators/role.validator');
const { listRolesLookup } = require('../services/role.service');

const getRoles = asyncHandler(async (req, res) => {
  const parsed = listRolesQuerySchema.safeParse(req.query || {});
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const roles = await listRolesLookup(parsed.data);

  return res.status(200).json({
    success: true,
    data: { roles },
    message: 'Roles fetched successfully',
    errors: null,
  });
});

module.exports = {
  getRoles,
};
