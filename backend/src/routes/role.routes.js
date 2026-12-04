const express = require('express');
const { requireAuth, requireRole } = require('../middlewares/auth.middleware');
const { getRoles } = require('../controllers/role.controller');

const router = express.Router();

router.get('/', requireAuth, requireRole('StoreOwner'), getRoles);

module.exports = router;
