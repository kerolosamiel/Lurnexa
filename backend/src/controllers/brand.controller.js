const { asyncHandler } = require('../utils');
const {
  brandIdParamSchema,
  createBrandSchema,
  updateBrandSchema,
} = require('../validators/brand.validator');
const {
  listPublicBrands,
  getPublicBrandById,
  createAdminBrand,
  updateAdminBrand,
  softDeleteAdminBrand,
} = require('../services/brand.service');

const getBrands = asyncHandler(async (_req, res) => {
  const brands = await listPublicBrands();

  return res.status(200).json({
    success: true,
    data: { brands },
    message: 'Brands fetched successfully',
    errors: null,
  });
});

const getBrandById = asyncHandler(async (req, res) => {
  const parsed = brandIdParamSchema.safeParse(req.params || {});
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const brand = await getPublicBrandById(parsed.data.id);

  return res.status(200).json({
    success: true,
    data: { brand },
    message: 'Brand fetched successfully',
    errors: null,
  });
});

const postAdminBrand = asyncHandler(async (req, res) => {
  const parsed = createBrandSchema.safeParse(req.body || {});
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const brand = await createAdminBrand(parsed.data);

  return res.status(201).json({
    success: true,
    data: { brand },
    message: 'Brand created successfully',
    errors: null,
  });
});

const patchAdminBrand = asyncHandler(async (req, res) => {
  const parsedParams = brandIdParamSchema.safeParse(req.params || {});
  if (!parsedParams.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsedParams.error.flatten().fieldErrors,
    });
  }

  const parsedBody = updateBrandSchema.safeParse(req.body || {});
  if (!parsedBody.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsedBody.error.flatten().fieldErrors,
    });
  }

  const brand = await updateAdminBrand(parsedParams.data.id, parsedBody.data);

  return res.status(200).json({
    success: true,
    data: { brand },
    message: 'Brand updated successfully',
    errors: null,
  });
});

const deleteAdminBrand = asyncHandler(async (req, res) => {
  const parsedParams = brandIdParamSchema.safeParse(req.params || {});
  if (!parsedParams.success) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed',
      errors: parsedParams.error.flatten().fieldErrors,
    });
  }

  const brand = await softDeleteAdminBrand(parsedParams.data.id);

  return res.status(200).json({
    success: true,
    data: { brand },
    message: 'Brand deactivated successfully',
    errors: null,
  });
});

module.exports = {
  getBrands,
  getBrandById,
  postAdminBrand,
  patchAdminBrand,
  deleteAdminBrand,
};
