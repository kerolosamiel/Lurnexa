const { asyncHandler } = require('../utils');
const { setAuthCookies, clearAuthCookies } = require('../utils/auth');
const {
  registerSchema,
  loginSchema,
  refreshSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} = require('../validators/auth.validator');

const {
  registerUser,
  loginUser,
  refreshSession,
  logoutSession,
  getCurrentUser,
  requestPasswordReset,
  resetPasswordWithToken,
} = require('../services/auth.service');

function extractCookie(req, name) {
  if (req.cookies && req.cookies[name]) {
    return req.cookies[name];
  }
  const rawCookie = req.headers?.cookie;
  if (!rawCookie) return null;

  for (const part of rawCookie.split(';')) {
    const [rawKey, ...rest] = part.trim().split('=');
    if (rawKey === name) {
      return decodeURIComponent(rest.join('='));
    }
  }
  return null;
}

function extractAccessToken(req) {
  const cookieToken = extractCookie(req, 'accessToken');
  if (cookieToken) {
    return cookieToken;
  }

  const authHeader = req.headers?.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }

  return null;
}

const forgotPassword = asyncHandler(async (req, res) => {
  const parsed = forgotPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const result = await requestPasswordReset(parsed.data);

  return res.status(200).json({
    success: true,
    data: result.resetToken ? { resetToken: result.resetToken } : null,
    message: 'If an account with that email exists, a password reset link has been sent',
    errors: null,
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  await resetPasswordWithToken(parsed.data);
  clearAuthCookies(res);

  return res.status(200).json({
    success: true,
    data: null,
    message: 'Password has been reset successfully. Please sign in again.',
    errors: null,
  });
});

const register = asyncHandler(async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const user = await registerUser(parsed.data);

  return res.status(201).json({
    success: true,
    data: { user },
    message: 'Account registered successfully',
    errors: null,
  });
});

const login = asyncHandler(async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const { user, accessToken, refreshToken } = await loginUser(parsed.data);
  setAuthCookies(res, { accessToken, refreshToken });

  return res.status(200).json({
    success: true,
    data: { user },
    message: 'Login successful',
    errors: null,
  });
});

const refresh = asyncHandler(async (req, res) => {
  const parsed = refreshSchema.safeParse(req.body || {});

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const rawRefreshToken = extractCookie(req, 'refreshToken') || parsed.data.refreshToken;
  const { user, accessToken, refreshToken } = await refreshSession(rawRefreshToken);
  setAuthCookies(res, { accessToken, refreshToken });

  return res.status(200).json({
    success: true,
    data: { user },
    message: 'Token refreshed successfully',
    errors: null,
  });
});

const logout = asyncHandler(async (req, res) => {
  const rawRefreshToken = extractCookie(req, 'refreshToken');
  await logoutSession(rawRefreshToken);
  clearAuthCookies(res);

  return res.status(200).json({
    success: true,
    data: null,
    message: 'Logged out successfully',
    errors: null,
  });
});

const me = asyncHandler(async (req, res) => {
  const rawAccessToken = extractAccessToken(req);
  const user = await getCurrentUser(rawAccessToken);

  return res.status(200).json({
    success: true,
    data: { user },
    message: 'Current user fetched successfully',
    errors: null,
  });
});

module.exports = {
  register,
  login,
  refresh,
  logout,
  me,
  forgotPassword,
  resetPassword,
};
