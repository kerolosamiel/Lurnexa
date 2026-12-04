const { prisma } = require('../config/prisma');

const HOME_PRODUCT_INCLUDE = {
  category: {
    select: { id: true, categoryName: true },
  },
  brand: {
    select: { id: true, brandName: true, logoUrl: true },
  },
  productImages: {
    select: { id: true, imageUrl: true, isPrimary: true, displayOrder: true },
  },
  itemsInventory: {
    select: { quantityInStock: true, reorderLevel: true },
  },
};

function parseBooleanFlag(value) {
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return undefined;
}

function roundTwoDecimals(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function slugify(text) {
  return String(text || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function resolveStockInfo(itemsInventory = []) {
  const rows = Array.isArray(itemsInventory) ? itemsInventory : [];
  const stockQuantity = rows.reduce((sum, item) => sum + Number(item.quantityInStock || 0), 0);
  const reorderLevel = rows.reduce(
    (minReorder, item) =>
      minReorder === null
        ? Number(item.reorderLevel ?? 0)
        : Math.min(minReorder, Number(item.reorderLevel ?? 0)),
    null
  );

  const inStock = stockQuantity > 0;
  let stockStatus = 'IN_STOCK';
  if (!inStock) {
    stockStatus = 'OUT_OF_STOCK';
  } else if (reorderLevel !== null && stockQuantity <= reorderLevel) {
    stockStatus = 'LOW_STOCK';
  }

  return { stockQuantity, inStock, stockStatus };
}

function resolvePrimaryImage(productImages = []) {
  const sorted = [...(Array.isArray(productImages) ? productImages : [])].sort(
    (a, b) => Number(a.displayOrder ?? 0) - Number(b.displayOrder ?? 0) || a.id - b.id
  );
  const primary = sorted.find((img) => Boolean(img.isPrimary)) || sorted[0];
  return primary ? primary.imageUrl : null;
}

function formatProductListItem(product) {
  const { stockQuantity, inStock, stockStatus } = resolveStockInfo(product.itemsInventory);
  const primaryImage = resolvePrimaryImage(product.productImages);

  return {
    id: product.id,
    productName: product.productName,
    sku: product.sku,
    description: product.description ?? null,
    price: roundTwoDecimals(Number(product.price)),
    isActive: Boolean(product.isActive),
    createdAt: product.createdAt,
    category: product.category
      ? {
          id: product.category.id,
          categoryName: product.category.categoryName,
          slug: slugify(product.category.categoryName) || String(product.category.id),
        }
      : { id: product.categoryId },
    brand: product.brand
      ? {
          id: product.brand.id,
          brandName: product.brand.brandName,
          logoUrl: product.brand.logoUrl ?? null,
        }
      : { id: product.brandId },
    primaryImage,
    stockQuantity,
    inStock,
    stockStatus,
  };
}

function buildWhereClause(query, categoryIds, brandIds) {
  const where = {
    isActive: true,
    category: { isActive: true },
    brand: { isActive: true },
  };

  if (categoryIds !== null) {
    where.categoryId = categoryIds.length > 0 ? { in: categoryIds } : -1;
  }

  if (brandIds !== null) {
    where.brandId = brandIds.length > 0 ? { in: brandIds } : -1;
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    where.price = {};
    if (query.minPrice !== undefined) where.price.gte = query.minPrice;
    if (query.maxPrice !== undefined) where.price.lte = query.maxPrice;
  }

  if (query.q) {
    const searchTerm = query.q;
    where.OR = [
      { productName: { contains: searchTerm } },
      { sku: { contains: searchTerm } },
      { description: { contains: searchTerm } },
    ];
  }

  return where;
}

function buildOrderBy(sortKey) {
  switch (sortKey) {
    case 'price_asc':
      return [{ price: 'asc' }, { id: 'asc' }];
    case 'price_desc':
      return [{ price: 'desc' }, { id: 'asc' }];
    case 'name':
      return [{ productName: 'asc' }, { id: 'asc' }];
    case 'newest':
    default:
      return [{ createdAt: 'desc' }, { id: 'desc' }];
  }
}

function buildRatingSummary(reviews = []) {
  const approved = (Array.isArray(reviews) ? reviews : []).filter((r) => Boolean(r.isApproved));

  const breakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const rev of approved) {
    const score = Number(rev.rating);
    if (score >= 1 && score <= 5) {
      breakdown[score] += 1;
    }
  }

  const totalReviews = approved.length;
  const averageRating =
    totalReviews === 0
      ? 0
      : roundTwoDecimals(
          approved.reduce((sum, r) => sum + Number(r.rating || 0), 0) / totalReviews
        );

  return {
    averageRating,
    totalReviews,
    breakdown,
  };
}

function formatProductDetails(product) {
  const images = [...(Array.isArray(product.productImages) ? product.productImages : [])]
    .sort(
      (a, b) =>
        Number(a.displayOrder ?? 0) - Number(b.displayOrder ?? 0) || Number(a.id) - Number(b.id)
    )
    .map((img) => ({
      id: img.id,
      imageUrl: img.imageUrl,
      isPrimary: Boolean(img.isPrimary),
      displayOrder: Number(img.displayOrder ?? 0),
    }));

  const { stockQuantity, inStock, stockStatus } = resolveStockInfo(product.itemsInventory);
  const ratingSummary = buildRatingSummary(product.reviews);

  return {
    id: product.id,
    productName: product.productName,
    description: product.description ?? null,
    sku: product.sku,
    price: roundTwoDecimals(Number(product.price)),
    isActive: Boolean(product.isActive),
    createdAt: product.createdAt,
    updatedAt: product.updatedAt ?? null,
    category: product.category
      ? {
          id: product.category.id,
          categoryName: product.category.categoryName,
          description: product.category.description ?? null,
          imageUrl: product.category.imageUrl ?? null,
          slug: slugify(product.category.categoryName) || String(product.category.id),
        }
      : { id: product.categoryId },
    brand: product.brand
      ? {
          id: product.brand.id,
          brandName: product.brand.brandName,
          logoUrl: product.brand.logoUrl ?? null,
        }
      : { id: product.brandId },
    images,
    primaryImage: (images.find((img) => img.isPrimary) || images[0])?.imageUrl ?? null,
    stockQuantity,
    inStock,
    stockStatus,
    ratingSummary,
  };
}

async function resolveCategoryFilterIds(categoryParam) {
  if (!categoryParam) return null;

  const tokens = String(categoryParam)
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  if (tokens.length === 0) return null;

  const numericIds = tokens.filter((t) => /^\d+$/.test(t)).map(Number);
  const nameOrSlugTokens = tokens.filter((t) => !/^\d+$/.test(t)).map((t) => t.toLowerCase());

  const ids = new Set(numericIds);

  if (nameOrSlugTokens.length > 0) {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      select: { id: true, categoryName: true },
    });

    for (const cat of categories) {
      const catNameLower = String(cat.categoryName || '')
        .trim()
        .toLowerCase();
      const catSlug = slugify(cat.categoryName);
      if (nameOrSlugTokens.includes(catNameLower) || nameOrSlugTokens.includes(catSlug)) {
        ids.add(cat.id);
      }
    }
  }

  return Array.from(ids);
}

async function resolveBrandFilterIds(brandParam) {
  if (!brandParam) return null;

  const tokens = String(brandParam)
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  if (tokens.length === 0) return null;

  const numericIds = tokens.filter((t) => /^\d+$/.test(t)).map(Number);
  const nameTokens = tokens.filter((t) => !/^\d+$/.test(t)).map((t) => t.toLowerCase());

  const ids = new Set(numericIds);

  if (nameTokens.length > 0) {
    const brands = await prisma.brand.findMany({
      where: { isActive: true },
      select: { id: true, brandName: true },
    });

    for (const br of brands) {
      const brandNameLower = String(br.brandName || '')
        .trim()
        .toLowerCase();
      if (nameTokens.includes(brandNameLower)) {
        ids.add(br.id);
      }
    }
  }

  return Array.from(ids);
}

async function listPublicProducts(query = {}) {
  const [categoryIds, brandIds] = await Promise.all([
    resolveCategoryFilterIds(query.category),
    resolveBrandFilterIds(query.brand),
  ]);

  const where = buildWhereClause(query, categoryIds, brandIds);
  const orderBy = buildOrderBy(query.sort);
  const inStockFlag = parseBooleanFlag(query.inStock);

  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 20;

  const include = {
    category: {
      select: { id: true, categoryName: true },
    },
    brand: {
      select: { id: true, brandName: true, logoUrl: true },
    },
    productImages: {
      select: { id: true, imageUrl: true, isPrimary: true, displayOrder: true },
    },
    itemsInventory: {
      select: { quantityInStock: true, reorderLevel: true },
    },
  };

  if (inStockFlag === undefined) {
    const [total, rows] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include,
      }),
    ]);

    const items = rows.map(formatProductListItem);
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }

  const allMatchingRows = await prisma.product.findMany({
    where,
    orderBy,
    include,
  });

  const filteredItems = allMatchingRows
    .map(formatProductListItem)
    .filter((item) => item.inStock === inStockFlag);

  const total = filteredItems.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  const startIndex = (page - 1) * limit;
  const paginatedItems = filteredItems.slice(startIndex, startIndex + limit);

  return {
    items: paginatedItems,
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  };
}

async function getPublicProductById(productId) {
  const id = Number(productId);

  const product = await prisma.product.findFirst({
    where: {
      id,
      isActive: true,
      category: { isActive: true },
      brand: { isActive: true },
    },
    include: {
      category: {
        select: {
          id: true,
          categoryName: true,
          description: true,
          imageUrl: true,
        },
      },
      brand: {
        select: {
          id: true,
          brandName: true,
          logoUrl: true,
        },
      },
      productImages: {
        select: {
          id: true,
          imageUrl: true,
          isPrimary: true,
          displayOrder: true,
        },
      },
      itemsInventory: {
        select: {
          quantityInStock: true,
          reorderLevel: true,
        },
      },
      reviews: {
        select: {
          rating: true,
          isApproved: true,
        },
      },
    },
  });

  if (!product) {
    const notFoundErr = new Error('Product not found');
    notFoundErr.statusCode = 404;
    throw notFoundErr;
  }

  return formatProductDetails(product);
}

async function getRelatedProductsById(productId, options = {}) {
  const id = Number(productId);
  const limit = Number(options.limit) || 8;

  const baseProduct = await prisma.product.findFirst({
    where: {
      id,
      isActive: true,
      category: { isActive: true },
      brand: { isActive: true },
    },
    select: {
      id: true,
      categoryId: true,
      brandId: true,
    },
  });

  if (!baseProduct) {
    const notFoundErr = new Error('Product not found');
    notFoundErr.statusCode = 404;
    throw notFoundErr;
  }

  const relatedRows = await prisma.product.findMany({
    where: {
      id: { not: baseProduct.id },
      categoryId: baseProduct.categoryId,
      isActive: true,
      category: { isActive: true },
      brand: { isActive: true },
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: limit,
    include: {
      category: {
        select: { id: true, categoryName: true },
      },
      brand: {
        select: { id: true, brandName: true, logoUrl: true },
      },
      productImages: {
        select: { id: true, imageUrl: true, isPrimary: true, displayOrder: true },
      },
      itemsInventory: {
        select: { quantityInStock: true, reorderLevel: true },
      },
    },
  });

  const items = relatedRows.map(formatProductListItem);

  return {
    productId: baseProduct.id,
    categoryId: baseProduct.categoryId,
    items,
  };
}

async function listFeaturedProducts(options = {}) {
  const limit = Number(options.limit) || 8;

  const rows = await prisma.product.findMany({
    where: {
      isActive: true,
      category: { isActive: true },
      brand: { isActive: true },
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    include: HOME_PRODUCT_INCLUDE,
  });

  const formatted = rows.map(formatProductListItem);
  formatted.sort((a, b) => {
    if (a.inStock !== b.inStock) {
      return a.inStock ? -1 : 1;
    }
    return 0;
  });

  const items = formatted.slice(0, limit);
  return { items };
}

async function listNewProducts(options = {}) {
  const limit = Number(options.limit) || 8;

  const rows = await prisma.product.findMany({
    where: {
      isActive: true,
      category: { isActive: true },
      brand: { isActive: true },
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: limit,
    include: HOME_PRODUCT_INCLUDE,
  });

  return {
    items: rows.map(formatProductListItem),
  };
}

module.exports = {
  listPublicProducts,
  getPublicProductById,
  getRelatedProductsById,
  listFeaturedProducts,
  listNewProducts,
};
