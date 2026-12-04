const { prisma } = require('../config/prisma');

function slugifyCategoryName(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function formatCategoryItem(category) {
  return {
    id: category.id,
    categoryName: category.categoryName,
    slug: slugifyCategoryName(category.categoryName) || String(category.id),
    description: category.description ?? null,
    imageUrl: category.imageUrl ?? null,
    isActive: Boolean(category.isActive),
  };
}

function parseBooleanFlag(value) {
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return undefined;
}

function resolveCategoryNameInput(payload) {
  return String(payload.categoryName || payload.name || '').trim();
}

function resolveImageUrlInput(payload) {
  const raw = payload.imageUrl !== undefined ? payload.imageUrl : payload.image;
  if (raw === undefined) return undefined;
  if (raw === null || String(raw).trim() === '') return null;
  return String(raw).trim();
}

function resolveActiveInput(payload) {
  const raw = payload.isActive !== undefined ? payload.isActive : payload.active;
  return parseBooleanFlag(raw);
}

async function ensureUniqueCategoryName(categoryName, excludeId = null) {
  const normalized = categoryName.trim().toLowerCase();
  const candidates = await prisma.category.findMany({
    where: excludeId ? { id: { not: Number(excludeId) } } : undefined,
    select: { id: true, categoryName: true },
  });

  const duplicate = candidates.find(
    (item) =>
      String(item.categoryName || '')
        .trim()
        .toLowerCase() === normalized
  );

  if (duplicate) {
    const conflictErr = new Error('Category name already exists');
    conflictErr.statusCode = 409;
    throw conflictErr;
  }
}

async function listPublicCategories() {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: [{ categoryName: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      categoryName: true,
      description: true,
      imageUrl: true,
      isActive: true,
    },
  });

  return categories.map(formatCategoryItem);
}

async function getPublicCategoryBySlug(slugOrId) {
  const normalized = String(slugOrId || '')
    .trim()
    .toLowerCase();

  const activeCategories = await prisma.category.findMany({
    where: { isActive: true },
    select: {
      id: true,
      categoryName: true,
      description: true,
      imageUrl: true,
      isActive: true,
    },
  });

  const isNumericId = /^\d+$/.test(normalized);

  const matched = activeCategories.find((cat) => {
    if (isNumericId && cat.id === Number(normalized)) {
      return true;
    }
    return slugifyCategoryName(cat.categoryName) === normalized;
  });

  if (!matched) {
    const notFoundErr = new Error('Category not found');
    notFoundErr.statusCode = 404;
    throw notFoundErr;
  }

  return formatCategoryItem(matched);
}

async function listAdminCategories(query = {}) {
  const searchTerm = String(query.search || query.q || '').trim();
  const activeFlag = parseBooleanFlag(query.isActive !== undefined ? query.isActive : query.active);
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 20;
  const skip = (page - 1) * limit;

  const where = {};

  if (searchTerm) {
    where.OR = [
      { categoryName: { contains: searchTerm } },
      { description: { contains: searchTerm } },
    ];
  }

  if (activeFlag !== undefined) {
    where.isActive = activeFlag;
  }

  const [total, categories] = await Promise.all([
    prisma.category.count({ where }),
    prisma.category.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ id: 'desc' }],
      select: {
        id: true,
        categoryName: true,
        description: true,
        imageUrl: true,
        isActive: true,
      },
    }),
  ]);

  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    categories: categories.map(formatCategoryItem),
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  };
}

async function createAdminCategory(payload) {
  const categoryName = resolveCategoryNameInput(payload);
  await ensureUniqueCategoryName(categoryName);

  const imageUrl = resolveImageUrlInput(payload);
  const activeFlag = resolveActiveInput(payload);

  const created = await prisma.category.create({
    data: {
      categoryName,
      description:
        payload.description !== undefined &&
        payload.description !== null &&
        String(payload.description).trim() !== ''
          ? String(payload.description).trim()
          : null,
      imageUrl: imageUrl !== undefined ? imageUrl : null,
      isActive: activeFlag !== undefined ? activeFlag : true,
    },
    select: {
      id: true,
      categoryName: true,
      description: true,
      imageUrl: true,
      isActive: true,
    },
  });

  return formatCategoryItem(created);
}

async function updateAdminCategory(categoryId, payload) {
  const id = Number(categoryId);

  const existing = await prisma.category.findUnique({
    where: { id },
    select: {
      id: true,
      categoryName: true,
      description: true,
      imageUrl: true,
      isActive: true,
    },
  });

  if (!existing) {
    const notFoundErr = new Error('Category not found');
    notFoundErr.statusCode = 404;
    throw notFoundErr;
  }

  const updateData = {};

  if (payload.categoryName !== undefined || payload.name !== undefined) {
    const nextName = resolveCategoryNameInput(payload);
    if (
      nextName.toLowerCase() !==
      String(existing.categoryName || '')
        .trim()
        .toLowerCase()
    ) {
      await ensureUniqueCategoryName(nextName, existing.id);
    }
    updateData.categoryName = nextName;
  }

  if (payload.description !== undefined) {
    updateData.description =
      payload.description === null || String(payload.description).trim() === ''
        ? null
        : String(payload.description).trim();
  }

  const nextImageUrl = resolveImageUrlInput(payload);
  if (nextImageUrl !== undefined) {
    updateData.imageUrl = nextImageUrl;
  }

  const nextActive = resolveActiveInput(payload);
  if (nextActive !== undefined) {
    updateData.isActive = nextActive;
  }

  const updated =
    Object.keys(updateData).length > 0
      ? await prisma.category.update({
          where: { id: existing.id },
          data: updateData,
          select: {
            id: true,
            categoryName: true,
            description: true,
            imageUrl: true,
            isActive: true,
          },
        })
      : existing;

  return formatCategoryItem(updated);
}

module.exports = {
  slugifyCategoryName,
  listPublicCategories,
  getPublicCategoryBySlug,
  listAdminCategories,
  createAdminCategory,
  updateAdminCategory,
};
