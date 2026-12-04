const express = require('express');
const { requireAuth, requireRole } = require('../middlewares/auth.middleware');
const {
  postAdminBrand,
  patchAdminBrand,
  deleteAdminBrand,
} = require('../controllers/brand.controller');

const router = express.Router();

router.post('/brands', requireAuth, requireRole('StoreOwner'), postAdminBrand);
router.patch('/brands/:id', requireAuth, requireRole('StoreOwner'), patchAdminBrand);
router.delete('/brands/:id', requireAuth, requireRole('StoreOwner'), deleteAdminBrand);

module.exports = router;
