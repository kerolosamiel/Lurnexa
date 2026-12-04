const { asyncHandler } = require('../utils');
const { categorySlugParamSchema } = require('../validators/category.validator');
const { listPublicCategories, getPublicCategoryBySlug } = require('../services/category.service');

const getCategories = asyncHandler(async (req, res) => {
  const categories = await listPublicCategories();

  return res.status(200).json({
    success: true,
    data: { categories },
    message: 'Categories fetched successfully',
    errors: null,
  });
});

const getCategoryBySlug = asyncHandler(async (req, res) => {
  const parsed = categorySlugParamSchema.safeParse(req.params || {});
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const category = await getPublicCategoryBySlug(parsed.data.slug);

  return res.status(200).json({
    success: true,
    data: { category },
    message: 'Category fetched successfully',
    errors: null,
  });
});

module.exports = {
  getCategories,
  getCategoryBySlug,
};
