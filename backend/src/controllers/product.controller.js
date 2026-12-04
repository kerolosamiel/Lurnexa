const { asyncHandler } = require('../utils');
const { listProductsQuerySchema } = require('../validators/product.validator');
const { listPublicProducts } = require('../services/product.service');

const getProducts = asyncHandler(async (req, res) => {
  const parsed = listProductsQuerySchema.safeParse(req.query || {});
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const result = await listPublicProducts(parsed.data);

  return res.status(200).json({
    success: true,
    data: result,
    message: 'Products fetched successfully',
    errors: null,
  });
});

module.exports = {
  getProducts,
};
