const express = require('express');
const {
  getProducts,
  getProductById,
  getRelatedProducts,
} = require('../controllers/product.controller');

const router = express.Router();

router.get('/', getProducts);
router.get('/:id/related', getRelatedProducts);
router.get('/:id', getProductById);

module.exports = router;
