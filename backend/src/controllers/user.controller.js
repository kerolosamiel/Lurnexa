const { asyncHandler } = require('../utils');
const { clearAuthCookies } = require('../utils/auth');
const { updateProfileSchema, changePasswordSchema } = require('../validators/user.validator');
const { updateMyProfile, changeMyPassword } = require('../services/user.service');

const updateMe = asyncHandler(async (req, res) => {
  const parsed = updateProfileSchema.safeParse(req.body || {});
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const user = await updateMyProfile(req.user.id, parsed.data);

  return res.status(200).json({
    success: true,
    data: { user },
    message: 'Profile updated successfully',
    errors: null,
  });
});

const changeMePassword = asyncHandler(async (req, res) => {
  const parsed = changePasswordSchema.safeParse(req.body || {});
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  await changeMyPassword(req.user.id, parsed.data);
  clearAuthCookies(res);

  return res.status(200).json({
    success: true,
    data: null,
    message: 'Password changed successfully. Please sign in again.',
    errors: null,
  });
});

module.exports = {
  updateMe,
  changeMePassword,
};
