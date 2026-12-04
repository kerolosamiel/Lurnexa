const express = require('express');
const { requireAuth, requireRole } = require('../middlewares/auth.middleware');
const { getAdminProducts } = require('../controllers/adminProduct.controller');

const router = express.Router();

router.get('/products', requireAuth, requireRole('StoreOwner'), getAdminProducts);

module.exports = router;
