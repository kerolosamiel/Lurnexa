const express = require('express');
const { requireAuth, requireRole } = require('../middlewares/auth.middleware');
const { getAdminUsers, postAdminUser } = require('../controllers/adminUser.controller');

const router = express.Router();

router.get('/users', requireAuth, requireRole('StoreOwner'), getAdminUsers);
router.post('/users', requireAuth, requireRole('StoreOwner'), postAdminUser);

module.exports = router;
