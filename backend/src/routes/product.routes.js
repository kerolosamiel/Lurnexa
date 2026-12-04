const express = require('express');
const {
  getProducts,
  getFeaturedProducts,
  getNewProducts,
  getProductById,
  getRelatedProducts,
} = require('../controllers/product.controller');

const router = express.Router();

router.get('/', getProducts);
router.get('/featured', getFeaturedProducts);
router.get('/new', getNewProducts);
router.get('/:id/related', getRelatedProducts);
router.get('/:id', getProductById);

module.exports = router;
