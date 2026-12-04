const express = require('express');
const {
  register,
  login,
  refresh,
  logout,
  me,
  forgotPassword,
  resetPassword,
} = require('../controllers/auth.controller');
const { loginRateLimiter } = require('../middlewares/rateLimiters');

const router = express.Router();

router.post('/register', register);
router.post('/login', loginRateLimiter, login);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/me', me);

module.exports = router;
