const express = require('express');
const { requireAuth, requireRole } = require('../middlewares/auth.middleware');
const { stageCategoryImageUpload } = require('../middlewares/categoryUpload.middleware');
const {
  getAdminCategories,
  postAdminCategory,
  patchAdminCategory,
} = require('../controllers/category.controller');

const router = express.Router();

router.get('/categories', requireAuth, requireRole('StoreOwner'), getAdminCategories);
router.post(
  '/categories',
  requireAuth,
  requireRole('StoreOwner'),
  stageCategoryImageUpload,
  postAdminCategory
);
router.patch(
  '/categories/:id',
  requireAuth,
  requireRole('StoreOwner'),
  stageCategoryImageUpload,
  patchAdminCategory
);

module.exports = router;
