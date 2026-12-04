const { prisma } = require('../config/prisma');

function parseBooleanFlag(value, fallback = true) {
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return fallback;
}

function roundTwoDecimals(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function resolveActorUserId(user) {
  const rawId = user?.id ?? user?.userId ?? user?.sub;
  const parsed = Number(rawId);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function normalizeInitialStock(payload) {
  const nested = payload.initialStock || {};
  const inventoryIdRaw = nested.inventoryId ?? payload.inventoryId;
  const quantityRaw =
    nested.quantityInStock !== undefined ? nested.quantityInStock : payload.quantityInStock;
  const reorderRaw = nested.reorderLevel !== undefined ? nested.reorderLevel : payload.reorderLevel;

  const hasStockInput =
    inventoryIdRaw !== undefined || quantityRaw !== undefined || reorderRaw !== undefined;

  return {
    hasStockInput,
    inventoryId: inventoryIdRaw !== undefined ? Number(inventoryIdRaw) : null,
    quantityInStock: quantityRaw !== undefined ? Number(quantityRaw) : 0,
    reorderLevel: reorderRaw !== undefined ? Number(reorderRaw) : 0,
  };
}

async function createProductInTransaction(payload, actorUser) {
  const categoryId = Number(payload.categoryId);
  const brandId = Number(payload.brandId);
  const skuNormalized = String(payload.sku).trim();
  const isActive = parseBooleanFlag(payload.isActive, true);
  const createdBy = resolveActorUserId(actorUser);
  const stockSpec = normalizeInitialStock(payload);

  const [category, brand, existingSku] = await Promise.all([
    prisma.category.findUnique({ where: { id: categoryId } }),
    prisma.brand.findUnique({ where: { id: brandId } }),
    prisma.product.findFirst({
      where: { sku: skuNormalized },
      select: { id: true },
    }),
  ]);

  if (!category || !category.isActive) {
    const err = new Error('Category not found or inactive');
    err.statusCode = 404;
    throw err;
  }

  if (!brand || !brand.isActive) {
    const err = new Error('Brand not found or inactive');
    err.statusCode = 404;
    throw err;
  }

  if (existingSku) {
    const err = new Error('Product SKU already exists');
    err.statusCode = 409;
    throw err;
  }

  let targetInventoryId = stockSpec.inventoryId;
  if (targetInventoryId !== null) {
    const inv = await prisma.inventory.findUnique({
      where: { id: targetInventoryId },
      select: { id: true },
    });
    if (!inv) {
      const err = new Error('Inventory not found');
      err.statusCode = 404;
      throw err;
    }
  } else if (stockSpec.hasStockInput) {
    const defaultInv = await prisma.inventory.findFirst({
      orderBy: { id: 'asc' },
      select: { id: true },
    });
    if (!defaultInv) {
      const err = new Error('No inventory warehouse found for initial stock');
      err.statusCode = 400;
      throw err;
    }
    targetInventoryId = defaultInv.id;
  }

  const imagesInput = Array.isArray(payload.images) ? payload.images : [];

  const createdResult = await prisma.$transaction(async (tx) => {
    const product = await tx.product.create({
      data: {
        productName: String(payload.productName).trim(),
        description:
          payload.description !== undefined &&
          payload.description !== null &&
          String(payload.description).trim() !== ''
            ? String(payload.description).trim()
            : null,
        sku: skuNormalized,
        price: roundTwoDecimals(Number(payload.price)).toFixed(2),
        isActive,
        createdBy,
        categoryId,
        brandId,
      },
    });

    let inventoryRecord = null;
    if (targetInventoryId !== null) {
      inventoryRecord = await tx.itemInventory.create({
        data: {
          productId: product.id,
          inventoryId: targetInventoryId,
          quantityInStock: stockSpec.quantityInStock,
          reorderLevel: stockSpec.reorderLevel,
        },
      });
    }

    let createdImages = [];
    if (imagesInput.length > 0) {
      for (const img of imagesInput) {
        const createdImg = await tx.productImage.create({
          data: {
            productId: product.id,
            imageUrl: img.imageUrl,
            isPrimary: parseBooleanFlag(img.isPrimary, false),
            displayOrder: Number(img.displayOrder ?? 0),
          },
        });
        createdImages.push(createdImg);
      }
    }

    return {
      product,
      inventory: inventoryRecord,
      images: createdImages,
    };
  });

  const stockQuantity = createdResult.inventory
    ? Number(createdResult.inventory.quantityInStock || 0)
    : 0;

  return {
    id: createdResult.product.id,
    productName: createdResult.product.productName,
    description: createdResult.product.description ?? null,
    sku: createdResult.product.sku,
    price: roundTwoDecimals(Number(createdResult.product.price)),
    isActive: Boolean(createdResult.product.isActive),
    createdAt: createdResult.product.createdAt,
    updatedAt: createdResult.product.updatedAt ?? null,
    createdBy: createdResult.product.createdBy ?? null,
    categoryId: createdResult.product.categoryId,
    brandId: createdResult.product.brandId,
    stockQuantity,
    inStock: stockQuantity > 0,
    inventory: createdResult.inventory,
    images: createdResult.images,
  };
}

module.exports = {
  createProductInTransaction,
};
