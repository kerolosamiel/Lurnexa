const { asyncHandler } = require('../utils');
const {
  productIdParamSchema,
  relatedProductsQuerySchema,
  homeProductsQuerySchema,
  listProductsQuerySchema,
} = require('../validators/product.validator');
const {
  listPublicProducts,
  getPublicProductById,
  getRelatedProductsById,
  listFeaturedProducts,
  listNewProducts,
} = require('../services/product.service');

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

const getFeaturedProducts = asyncHandler(async (req, res) => {
  const parsed = homeProductsQuerySchema.safeParse(req.query || {});
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const result = await listFeaturedProducts(parsed.data);

  return res.status(200).json({
    success: true,
    data: result,
    message: 'Featured products fetched successfully',
    errors: null,
  });
});

const getNewProducts = asyncHandler(async (req, res) => {
  const parsed = homeProductsQuerySchema.safeParse(req.query || {});
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const result = await listNewProducts(parsed.data);

  return res.status(200).json({
    success: true,
    data: result,
    message: 'New products fetched successfully',
    errors: null,
  });
});

const getProductById = asyncHandler(async (req, res) => {
  const parsed = productIdParamSchema.safeParse(req.params || {});
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const product = await getPublicProductById(parsed.data.id);

  return res.status(200).json({
    success: true,
    data: { product },
    message: 'Product fetched successfully',
    errors: null,
  });
});

const getRelatedProducts = asyncHandler(async (req, res) => {
  const parsedParams = productIdParamSchema.safeParse(req.params || {});
  if (!parsedParams.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsedParams.error.flatten().fieldErrors,
    });
  }

  const parsedQuery = relatedProductsQuerySchema.safeParse(req.query || {});
  if (!parsedQuery.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsedQuery.error.flatten().fieldErrors,
    });
  }

  const result = await getRelatedProductsById(parsedParams.data.id, parsedQuery.data);

  return res.status(200).json({
    success: true,
    data: result,
    message: 'Related products fetched successfully',
    errors: null,
  });
});

module.exports = {
  getProducts,
  getFeaturedProducts,
  getNewProducts,
  getProductById,
  getRelatedProducts,
};
