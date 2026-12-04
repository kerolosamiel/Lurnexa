const request = require('supertest');
const app = require('../src/app');
const { prisma } = require('../src/config/prisma');

describe('Featured and new products endpoints (KE-041)', () => {
  let category;
  let brand;
  let activeProduct;
  let inactiveProduct;

  beforeAll(async () => {
    const suffix = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;

    category = await prisma.category.create({
      data: {
        categoryName: `Home Cat ${suffix}`,
        description: 'Home products category',
        isActive: true,
      },
    });

    brand = await prisma.brand.create({
      data: {
        brandName: `Home Brand ${suffix}`,
        isActive: true,
      },
    });

    activeProduct = await prisma.product.create({
      data: {
        productName: `New Active Product ${suffix}`,
        description: 'Active product for home endpoints',
        sku: `HOME-ACT-${suffix}`,
        price: 180,
        isActive: true,
        categoryId: category.id,
        brandId: brand.id,
      },
    });

    inactiveProduct = await prisma.product.create({
      data: {
        productName: `Inactive Home Product ${suffix}`,
        description: 'Should never appear on home endpoints',
        sku: `HOME-INACT-${suffix}`,
        price: 250,
        isActive: false,
        categoryId: category.id,
        brandId: brand.id,
      },
    });
  });

  afterAll(async () => {
    const productIds = [activeProduct?.id, inactiveProduct?.id].filter(Boolean);
    if (productIds.length > 0) {
      await prisma.productImage.deleteMany({
        where: { productId: { in: productIds } },
      });
      await prisma.review.deleteMany({
        where: { productId: { in: productIds } },
      });
      await prisma.product.deleteMany({
        where: { id: { in: productIds } },
      });
    }

    if (category?.id) {
      await prisma.category.deleteMany({ where: { id: category.id } });
    }

    if (brand?.id) {
      await prisma.brand.deleteMany({ where: { id: brand.id } });
    }
  });

  test('KE-041: GET /products/featured and GET /products/new return active products and exclude inactive ones', async () => {
    const [featuredRes, newRes] = await Promise.all([
      request(app).get('/products/featured').query({ limit: 20 }),
      request(app).get('/products/new').query({ limit: 20 }),
    ]);

    expect(featuredRes.statusCode).toBe(200);
    expect(featuredRes.body.success).toBe(true);
    expect(Array.isArray(featuredRes.body.data.items)).toBe(true);
    const featuredIds = featuredRes.body.data.items.map((p) => p.id);
    expect(featuredIds).toContain(activeProduct.id);
    expect(featuredIds).not.toContain(inactiveProduct.id);

    expect(newRes.statusCode).toBe(200);
    expect(newRes.body.success).toBe(true);
    expect(Array.isArray(newRes.body.data.items)).toBe(true);
    const newIds = newRes.body.data.items.map((p) => p.id);
    expect(newIds).toContain(activeProduct.id);
    expect(newIds).not.toContain(inactiveProduct.id);
  });

  test('KE-041: GET /products/featured and GET /products/new return 400 on invalid limit', async () => {
    const badFeatured = await request(app).get('/products/featured').query({ limit: 0 });
    expect(badFeatured.statusCode).toBe(400);
    expect(badFeatured.body.success).toBe(false);

    const badNew = await request(app).get('/products/new').query({ limit: -5 });
    expect(badNew.statusCode).toBe(400);
    expect(badNew.body.success).toBe(false);
  });
});
