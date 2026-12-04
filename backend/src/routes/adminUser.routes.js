const express = require('express');
const { requireAuth, requireRole } = require('../middlewares/auth.middleware');
const {
  getAdminUsers,
  postAdminUser,
  patchAdminUser,
  patchAdminUserStatus,
  postAdminResetUserPassword,
} = require('../controllers/adminUser.controller');

const router = express.Router();

router.get('/users', requireAuth, requireRole('StoreOwner'), getAdminUsers);
router.post('/users', requireAuth, requireRole('StoreOwner'), postAdminUser);
router.patch('/users/:id', requireAuth, requireRole('StoreOwner'), patchAdminUser);
router.patch('/users/:id/status', requireAuth, requireRole('StoreOwner'), patchAdminUserStatus);
router.post(
  '/users/:id/reset-password',
  requireAuth,
  requireRole('StoreOwner'),
  postAdminResetUserPassword
);

module.exports = router;
