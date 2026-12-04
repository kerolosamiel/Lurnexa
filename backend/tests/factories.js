const bcrypt = require('bcrypt');
const { prisma } = require('../src/config/prisma');

let counter = 1;
const nextSeq = () => `${Date.now()}_${counter++}`;

async function createRoleFactory(roleName = `Role_${nextSeq()}`) {
  const existing = await prisma.role.findFirst({ where: { roleName } });
  if (existing) return existing;
  return prisma.role.create({
    data: { roleName },
  });
}

async function createUserFactory(overrides = {}) {
  const seq = nextSeq();
  const role = overrides.roleId
    ? { id: overrides.roleId }
    : await createRoleFactory(overrides.roleName || 'Customer');

  const plainPassword = overrides.password || 'TestPassword@123';
  const passwordHash = await bcrypt.hash(plainPassword, 10);

  return prisma.user.create({
    data: {
      roleId: role.id,
      firstName: overrides.firstName || 'Test',
      lastName: overrides.lastName || 'User',
      email: overrides.email || `user_${seq}@example.com`,
      password: overrides.passwordHashed || passwordHash,
      isActive: overrides.isActive ?? true,
    },
  });
}

async function createCategoryFactory(overrides = {}) {
  const seq = nextSeq();
  return prisma.category.create({
    data: {
      categoryName: overrides.categoryName || `Category_${seq}`,
      description: overrides.description || 'Test dental category',
      imageUrl: overrides.imageUrl || '/images/categories/test.jpg',
      isActive: overrides.isActive ?? true,
    },
  });
}

async function createBrandFactory(overrides = {}) {
  const seq = nextSeq();
  return prisma.brand.create({
    data: {
      brandName: overrides.brandName || `Brand_${seq}`,
      logoUrl: overrides.logoUrl || '/images/brands/test.png',
      isActive: overrides.isActive ?? true,
    },
  });
}

async function createProductFactory(overrides = {}) {
  const seq = nextSeq();
  const brand = overrides.brandId ? { id: overrides.brandId } : await createBrandFactory();
  const category = overrides.categoryId
    ? { id: overrides.categoryId }
    : await createCategoryFactory();

  return prisma.product.create({
    data: {
      productName: overrides.productName || `Dental Product ${seq}`,
      description: overrides.description || 'Test dental supply description',
      sku: overrides.sku || `SKU-${seq}`,
      price: overrides.price ?? 250.0,
      brandId: brand.id,
      categoryId: category.id,
      createdBy: overrides.createdBy ?? null,
      updatedBy: overrides.updatedBy ?? null,
      isActive: overrides.isActive ?? true,
    },
  });
}

module.exports = {
  createRoleFactory,
  createUserFactory,
  createCategoryFactory,
  createBrandFactory,
  createProductFactory,
};
