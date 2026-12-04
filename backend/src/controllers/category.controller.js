const { asyncHandler } = require('../utils');
const { persistStagedCategoryImage } = require('../middlewares/categoryUpload.middleware');
const {
  categorySlugParamSchema,
  categoryIdParamSchema,
  listAdminCategoriesQuerySchema,
  createAdminCategorySchema,
  updateAdminCategorySchema,
} = require('../validators/category.validator');
const {
  listPublicCategories,
  getPublicCategoryBySlug,
  listAdminCategories,
  createAdminCategory,
  updateAdminCategory,
} = require('../services/category.service');

function attachUploadedImageToBody(req) {
  const body = { ...(req.body || {}) };
  if (req.file) {
    body.imageUrl = `/uploads/categories/${req.file.filename}`;
  }
  return body;
}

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

const getAdminCategories = asyncHandler(async (req, res) => {
  const parsed = listAdminCategoriesQuerySchema.safeParse(req.query || {});
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const result = await listAdminCategories(parsed.data);

  return res.status(200).json({
    success: true,
    data: result,
    message: 'Admin categories fetched successfully',
    errors: null,
  });
});

const postAdminCategory = asyncHandler(async (req, res) => {
  const parsed = createAdminCategorySchema.safeParse(req.body || {});
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  let category = await createAdminCategory(parsed.data);

  if (req.file) {
    const uploadedImageUrl = await persistStagedCategoryImage(req.file);
    category = await updateAdminCategory(category.id, { imageUrl: uploadedImageUrl });
  }

  return res.status(201).json({
    success: true,
    data: { category },
    message: 'Category created successfully',
    errors: null,
  });
});

const patchAdminCategory = asyncHandler(async (req, res) => {
  const parsedParams = categoryIdParamSchema.safeParse(req.params || {});
  if (!parsedParams.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsedParams.error.flatten().fieldErrors,
    });
  }

  const parsedBody = updateAdminCategorySchema.safeParse(req.body || {});
  if (!parsedBody.success && !req.file) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsedBody.error.flatten().fieldErrors,
    });
  }

  const updatePayload = parsedBody.success ? { ...parsedBody.data } : {};
  let category = await updateAdminCategory(parsedParams.data.id, updatePayload);

  if (req.file) {
    const uploadedImageUrl = await persistStagedCategoryImage(req.file);
    category = await updateAdminCategory(category.id, { imageUrl: uploadedImageUrl });
  }

  return res.status(200).json({
    success: true,
    data: { category },
    message: 'Category updated successfully',
    errors: null,
  });
});

module.exports = {
  getCategories,
  getCategoryBySlug,
  getAdminCategories,
  postAdminCategory,
  patchAdminCategory,
};
