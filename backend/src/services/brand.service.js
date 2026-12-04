const { prisma } = require('../config/prisma');

function getBrandSchemaInfo() {
  const fields = prisma.brand?.fields || {};
  const nameField = fields.brandName ? 'brandName' : 'name';
  const hasDescription = Boolean(fields.description);
  const logoField = fields.logoUrl ? 'logoUrl' : fields.imageUrl ? 'imageUrl' : null;
  const hasIsActive = Boolean(fields.isActive);

  return { nameField, hasDescription, logoField, hasIsActive };
}

function parseBooleanFlag(value) {
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return undefined;
}

function formatBrandItem(brand) {
  const { nameField, hasDescription, logoField, hasIsActive } = getBrandSchemaInfo();
  const resolvedName = brand[nameField] ?? brand.brandName ?? brand.name;

  const formatted = {
    id: brand.id,
    [nameField]: resolvedName,
  };

  if (hasDescription) {
    formatted.description = brand.description ?? null;
  }

  if (logoField) {
    formatted[logoField] = brand[logoField] ?? null;
  }

  if (hasIsActive) {
    formatted.isActive = Boolean(brand.isActive);
  }

  return formatted;
}

function resolveNameInput(payload) {
  return String(payload.brandName || payload.name || '').trim();
}

function resolveLogoInput(payload) {
  const raw = payload.logoUrl !== undefined ? payload.logoUrl : payload.imageUrl;
  if (raw === undefined) return undefined;
  if (raw === null || String(raw).trim() === '') return null;
  return String(raw).trim();
}

function resolveActiveInput(payload) {
  const raw = payload.isActive !== undefined ? payload.isActive : payload.active;
  return parseBooleanFlag(raw);
}

async function ensureUniqueBrandName(brandName, excludeId = null) {
  const { nameField } = getBrandSchemaInfo();
  const normalized = brandName.trim().toLowerCase();

  const candidates = await prisma.brand.findMany({
    where: excludeId ? { id: { not: Number(excludeId) } } : undefined,
    select: { id: true, [nameField]: true },
  });

  const duplicate = candidates.find(
    (item) =>
      String(item[nameField] || '')
        .trim()
        .toLowerCase() === normalized
  );

  if (duplicate) {
    const conflictErr = new Error('Brand name already exists');
    conflictErr.statusCode = 409;
    throw conflictErr;
  }
}

async function listPublicBrands() {
  const { nameField, hasIsActive } = getBrandSchemaInfo();
  const where = hasIsActive ? { isActive: true } : {};

  const brands = await prisma.brand.findMany({
    where,
    orderBy: [{ [nameField]: 'asc' }, { id: 'asc' }],
  });

  return brands.map(formatBrandItem);
}

async function getPublicBrandById(brandId) {
  const { hasIsActive } = getBrandSchemaInfo();
  const where = {
    id: Number(brandId),
    ...(hasIsActive ? { isActive: true } : {}),
  };

  const brand = await prisma.brand.findFirst({ where });

  if (!brand) {
    const notFoundErr = new Error('Brand not found');
    notFoundErr.statusCode = 404;
    throw notFoundErr;
  }

  return formatBrandItem(brand);
}

async function createAdminBrand(payload) {
  const { nameField, hasDescription, logoField, hasIsActive } = getBrandSchemaInfo();
  const nameValue = resolveNameInput(payload);

  await ensureUniqueBrandName(nameValue);

  const data = {
    [nameField]: nameValue,
  };

  if (hasDescription) {
    data.description =
      payload.description !== undefined &&
      payload.description !== null &&
      String(payload.description).trim() !== ''
        ? String(payload.description).trim()
        : null;
  }

  if (logoField) {
    const logoVal = resolveLogoInput(payload);
    data[logoField] = logoVal !== undefined ? logoVal : null;
  }

  if (hasIsActive) {
    const activeVal = resolveActiveInput(payload);
    data.isActive = activeVal !== undefined ? activeVal : true;
  }

  const created = await prisma.brand.create({ data });
  return formatBrandItem(created);
}

async function updateAdminBrand(brandId, payload) {
  const id = Number(brandId);
  const { nameField, hasDescription, logoField, hasIsActive } = getBrandSchemaInfo();

  const existing = await prisma.brand.findUnique({ where: { id } });
  if (!existing) {
    const notFoundErr = new Error('Brand not found');
    notFoundErr.statusCode = 404;
    throw notFoundErr;
  }

  const updateData = {};

  if (payload.brandName !== undefined || payload.name !== undefined) {
    const nextName = resolveNameInput(payload);
    if (
      nextName.toLowerCase() !==
      String(existing[nameField] || '')
        .trim()
        .toLowerCase()
    ) {
      await ensureUniqueBrandName(nextName, existing.id);
    }
    updateData[nameField] = nextName;
  }

  if (hasDescription && payload.description !== undefined) {
    updateData.description =
      payload.description === null || String(payload.description).trim() === ''
        ? null
        : String(payload.description).trim();
  }

  if (logoField) {
    const nextLogo = resolveLogoInput(payload);
    if (nextLogo !== undefined) {
      updateData[logoField] = nextLogo;
    }
  }

  if (hasIsActive) {
    const nextActive = resolveActiveInput(payload);
    if (nextActive !== undefined) {
      updateData.isActive = nextActive;
    }
  }

  const updated =
    Object.keys(updateData).length > 0
      ? await prisma.brand.update({
          where: { id: existing.id },
          data: updateData,
        })
      : existing;

  return formatBrandItem(updated);
}

async function softDeleteAdminBrand(brandId) {
  const id = Number(brandId);
  const { hasIsActive } = getBrandSchemaInfo();

  const existing = await prisma.brand.findUnique({ where: { id } });
  if (!existing) {
    const notFoundErr = new Error('Brand not found');
    notFoundErr.statusCode = 404;
    throw notFoundErr;
  }

  if (!hasIsActive) {
    const deleted = await prisma.brand.delete({ where: { id } });
    return formatBrandItem(deleted);
  }

  const softDeleted = await prisma.brand.update({
    where: { id },
    data: { isActive: false },
  });

  return formatBrandItem(softDeleted);
}

module.exports = {
  getBrandSchemaInfo,
  listPublicBrands,
  getPublicBrandById,
  createAdminBrand,
  updateAdminBrand,
  softDeleteAdminBrand,
};
