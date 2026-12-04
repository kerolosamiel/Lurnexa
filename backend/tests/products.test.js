const request = require('supertest');
const app = require('../src/app');
const { prisma } = require('../src/config/prisma');

describe('Product list endpoint (KE-038)', () => {
  const createdProductIds = [];
  let categoryId;
  let brandId;

  beforeAll(async () => {
    const suffix = Date.now();
    const cat = await prisma.category.create({
      data: {
        categoryName: `Prod Cat ${suffix}`,
        description: 'Test category',
        isActive: true,
      },
    });
    categoryId = cat.id;

    const brand = await prisma.brand.create({
      data: {
        brandName: `Prod Brand ${suffix}`,
        isActive: true,
      },
    });
    brandId = brand.id;
  });

  afterEach(async () => {
    if (createdProductIds.length > 0) {
      await prisma.productImage.deleteMany({
        where: { productId: { in: createdProductIds } },
      });
      await prisma.review.deleteMany({
        where: { productId: { in: createdProductIds } },
      });
      await prisma.product.deleteMany({
        where: { id: { in: createdProductIds } },
      });
      createdProductIds.length = 0;
    }
  });

  afterAll(async () => {
    if (categoryId) {
      await prisma.category.deleteMany({ where: { id: categoryId } });
    }
    if (brandId) {
      await prisma.brand.deleteMany({ where: { id: brandId } });
    }
  });

  test('KE-038: GET /products returns only active products with primaryImage, stockStatus, and ratingAverage', async () => {
    const suffix = Date.now();
    const activeProduct = await prisma.product.create({
      data: {
        productName: `Scaler Pro ${suffix}`,
        description: 'Ultrasonic dental scaler',
        sku: `SKU-${suffix}-1`,
        price: 250.5,
        isActive: true,
        categoryId,
        brandId,
        productImages: {
          create: [
            { imageUrl: '/uploads/products/1.png', isPrimary: true, displayOrder: 0 },
            { imageUrl: '/uploads/products/2.png', isPrimary: false, displayOrder: 1 },
          ],
        },
      },
    });
    createdProductIds.push(activeProduct.id);

    const inactiveProduct = await prisma.product.create({
      data: {
        productName: `Hidden Scaler ${suffix}`,
        description: 'Inactive product',
        sku: `SKU-${suffix}-2`,
        price: 500,
        isActive: false,
        categoryId,
        brandId,
      },
    });
    createdProductIds.push(inactiveProduct.id);

    const res = await request(app)
      .get('/products')
      .query({
        category: String(categoryId),
        brand: String(brandId),
        q: String(suffix),
        sort: 'price_asc',
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.items)).toBe(true);

    const ids = res.body.data.items.map((p) => p.id);
    expect(ids).toContain(activeProduct.id);
    expect(ids).not.toContain(inactiveProduct.id);

    const item = res.body.data.items[0];
    expect(item.productName).toBe(`Scaler Pro ${suffix}`);
    expect(item.primaryImage).toBe('/uploads/products/1.png');
    expect(typeof item.stockStatus).toBe('string');
    expect(typeof item.stockQuantity).toBe('number');
  });

  test('KE-038: GET /products returns 400 when minPrice > maxPrice', async () => {
    const res = await request(app).get('/products').query({ minPrice: 300, maxPrice: 100 });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
