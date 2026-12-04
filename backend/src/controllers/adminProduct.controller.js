const { asyncHandler } = require('../utils');
const { listAdminProductsQuerySchema } = require('../validators/adminProduct.validator');
const { listAdminProducts } = require('../services/adminProduct.service');

const getAdminProducts = asyncHandler(async (req, res) => {
  const parsed = listAdminProductsQuerySchema.safeParse(req.query || {});
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const result = await listAdminProducts(parsed.data);

  return res.status(200).json({
    success: true,
    data: result,
    message: 'Admin products fetched successfully',
    errors: null,
  });
});

module.exports = {
  getAdminProducts,
};
