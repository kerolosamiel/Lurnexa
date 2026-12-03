const { asyncHandler } = require('../utils');
const {
  listUsersQuerySchema,
  createStaffUserSchema,
  userIdParamSchema,
  updateAdminUserSchema,
} = require('../validators/adminUser.validator');

const {
  listUsersForAdmin,
  createStaffUser,
  updateUserByAdmin,
} = require('../services/adminUser.service');

const getAdminUsers = asyncHandler(async (req, res) => {
  const parsed = listUsersQuerySchema.safeParse(req.query || {});
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const result = await listUsersForAdmin(parsed.data);

  return res.status(200).json({
    success: true,
    data: result,
    message: 'Users fetched successfully',
    errors: null,
  });
});

const postAdminUser = asyncHandler(async (req, res) => {
  const parsed = createStaffUserSchema.safeParse(req.body || {});
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const result = await createStaffUser(parsed.data);

  return res.status(201).json({
    success: true,
    data: result,
    message: 'Staff user created successfully and temporary password email sent',
    errors: null,
  });
});

const patchAdminUser = asyncHandler(async (req, res) => {
  const parsedParams = userIdParamSchema.safeParse(req.params || {});
  if (!parsedParams.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsedParams.error.flatten().fieldErrors,
    });
  }

  const parsedBody = updateAdminUserSchema.safeParse(req.body || {});
  if (!parsedBody.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsedBody.error.flatten().fieldErrors,
    });
  }

  const user = await updateUserByAdmin(parsedParams.data.id, parsedBody.data, req.user.id);

  return res.status(200).json({
    success: true,
    data: { user },
    message: 'User updated successfully',
    errors: null,
  });
});

module.exports = {
  getAdminUsers,
  postAdminUser,
  patchAdminUser,
};
