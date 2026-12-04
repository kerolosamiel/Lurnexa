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

async function listPublicCategories() {
  const categories = await prisma.category.findMany({
    where: {
      isActive: true,
    },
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
    where: {
      isActive: true,
    },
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

module.exports = {
  slugifyCategoryName,
  listPublicCategories,
  getPublicCategoryBySlug,
};
