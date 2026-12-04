const rateLimit = require('express-rate-limit');

const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.LOGIN_RATE_LIMIT_MAX || 10),
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test' && process.env.ENABLE_TEST_RATE_LIMIT !== 'true',
  handler: (_req, res) => {
    return res.status(429).json({
      success: false,
      data: null,
      message: 'Too many login attempts. Please try again later.',
      errors: null,
    });
  },
});

module.exports = {
  loginRateLimiter,
};
