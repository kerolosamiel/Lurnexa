const { asyncHandler } = require('../utils');
const { createProductSchema } = require('../validators/createProduct.validator');
const { createProductInTransaction } = require('../services/createProduct.service');

const postAdminProduct = asyncHandler(async (req, res) => {
  const parsed = createProductSchema.safeParse(req.body || {});
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const product = await createProductInTransaction(parsed.data, req.user);

  return res.status(201).json({
    success: true,
    data: { product },
    message: 'Product created successfully',
    errors: null,
  });
});

module.exports = {
  postAdminProduct,
};
