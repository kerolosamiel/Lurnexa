const express = require('express');
const { requireAuth, requireRole } = require('../middlewares/auth.middleware');
const { getAdminUsers, postAdminUser } = require('../controllers/adminUser.controller');
const { patchAdminUser } = require('../controllers/adminUser.controller');
const { patchAdminUserStatus } = require('../controllers/adminUser.controller');

const router = express.Router();

router.get('/users', requireAuth, requireRole('StoreOwner'), getAdminUsers);
router.post('/users', requireAuth, requireRole('StoreOwner'), postAdminUser);
router.patch('/users/:id', requireAuth, requireRole('StoreOwner'), patchAdminUser);
router.patch('/users/:id/status', requireAuth, requireRole('StoreOwner'), patchAdminUserStatus);

module.exports = router;
