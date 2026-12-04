const express = require('express');
const { requireAuth, requireRole } = require('../middlewares/auth.middleware');
const { getAdminProducts } = require('../controllers/adminProduct.controller');
const { postAdminProduct } = require('../controllers/createProduct.controller');

const router = express.Router();

router.get('/products', requireAuth, requireRole('StoreOwner'), getAdminProducts);
router.post('/products', requireAuth, requireRole('StoreOwner'), postAdminProduct);

module.exports = router;
