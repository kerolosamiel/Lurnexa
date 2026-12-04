const { prisma } = require('../config/prisma');

function parseBooleanFlag(value) {
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return undefined;
}

function roundTwoDecimals(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function resolveAdminStockInfo(itemsInventory = []) {
  const rows = Array.isArray(itemsInventory) ? itemsInventory : [];
  const stockQuantity = rows.reduce((sum, row) => sum + Number(row.quantityInStock || 0), 0);
  const reorderLevel = rows.reduce((sum, row) => sum + Number(row.reorderLevel || 0), 0);

  const inStock = stockQuantity > 0;
  const isLowStock = reorderLevel > 0 ? stockQuantity <= reorderLevel : stockQuantity <= 0;

  let stockStatus = 'IN_STOCK';
  if (stockQuantity <= 0) {
    stockStatus = 'OUT_OF_STOCK';
  } else if (isLowStock) {
    stockStatus = 'LOW_STOCK';
  }

  return {
    stockQuantity,
    reorderLevel,
    inStock,
    isLowStock,
    stockStatus,
  };
}

function resolvePrimaryImage(productImages = []) {
  const sorted = [...(Array.isArray(productImages) ? productImages : [])].sort(
    (a, b) =>
      Number(a.displayOrder ?? 0) - Number(b.displayOrder ?? 0) || Number(a.id) - Number(b.id)
  );
  const primary = sorted.find((img) => Boolean(img.isPrimary)) || sorted[0];
  return primary ? primary.imageUrl : null;
}

function formatAdminProductItem(product) {
  const { stockQuantity, reorderLevel, inStock, isLowStock, stockStatus } = resolveAdminStockInfo(
    product.itemsInventory
  );

  const primaryImage = resolvePrimaryImage(product.productImages);

  return {
    id: product.id,
    productName: product.productName,
    sku: product.sku,
    description: product.description ?? null,
    price: roundTwoDecimals(Number(product.price)),
    isActive: Boolean(product.isActive),
    createdAt: product.createdAt,
    updatedAt: product.updatedAt ?? null,
    category: product.category
      ? {
          id: product.category.id,
          categoryName: product.category.categoryName,
          isActive: Boolean(product.category.isActive),
        }
      : { id: product.categoryId },
    brand: product.brand
      ? {
          id: product.brand.id,
          brandName: product.brand.brandName,
          logoUrl: product.brand.logoUrl ?? null,
          isActive: Boolean(product.brand.isActive),
        }
      : { id: product.brandId },
    primaryImage,
    stockQuantity,
    reorderLevel,
    inStock,
    isLowStock,
    stockStatus,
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
  const nameTokens = tokens.filter((t) => !/^\d+$/.test(t)).map((t) => t.toLowerCase());

  const ids = new Set(numericIds);

  if (nameTokens.length > 0) {
    const categories = await prisma.category.findMany({
      select: { id: true, categoryName: true },
    });

    for (const cat of categories) {
      const catNameLower = String(cat.categoryName || '')
        .trim()
        .toLowerCase();
      if (nameTokens.includes(catNameLower)) {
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

function buildAdminWhereClause(query, categoryIds, brandIds) {
  const where = {};

  const activeFlag = parseBooleanFlag(query.active);
  if (activeFlag !== undefined) {
    where.isActive = activeFlag;
  }

  if (categoryIds !== null) {
    where.categoryId = categoryIds.length > 0 ? { in: categoryIds } : -1;
  }

  if (brandIds !== null) {
    where.brandId = brandIds.length > 0 ? { in: brandIds } : -1;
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

async function listAdminProducts(query = {}) {
  const [categoryIds, brandIds] = await Promise.all([
    resolveCategoryFilterIds(query.category),
    resolveBrandFilterIds(query.brand),
  ]);

  const where = buildAdminWhereClause(query, categoryIds, brandIds);
  const lowStockFlag = parseBooleanFlag(query.lowStock);
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 20;
  const orderBy = [{ createdAt: 'desc' }, { id: 'desc' }];

  const include = {
    category: {
      select: { id: true, categoryName: true, isActive: true },
    },
    brand: {
      select: { id: true, brandName: true, logoUrl: true, isActive: true },
    },
    productImages: {
      select: { id: true, imageUrl: true, isPrimary: true, displayOrder: true },
    },
    itemsInventory: {
      select: { quantityInStock: true, reorderLevel: true },
    },
  };

  if (lowStockFlag === undefined) {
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

    const items = rows.map(formatAdminProductItem);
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
    .map(formatAdminProductItem)
    .filter((item) => item.isLowStock === lowStockFlag);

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

module.exports = {
  listAdminProducts,
};
