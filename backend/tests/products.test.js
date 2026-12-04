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

  test('KE-039: GET /products/:id returns images ordered by DisplayOrder, brand, category, stockStatus, and ratingSummary', async () => {
    const suffix = Date.now();
    const product = await prisma.product.create({
      data: {
        productName: `Detail Scaler ${suffix}`,
        description: 'Full product detail test',
        sku: `SKU-DET-${suffix}`,
        price: 320,
        isActive: true,
        categoryId,
        brandId,
        productImages: {
          create: [
            { imageUrl: '/uploads/products/order-2.png', isPrimary: false, displayOrder: 2 },
            { imageUrl: '/uploads/products/order-1.png', isPrimary: true, displayOrder: 1 },
          ],
        },
      },
    });
    createdProductIds.push(product.id);

    const res = await request(app).get(`/products/${product.id}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.product.id).toBe(product.id);
    expect(res.body.data.product.images.map((i) => i.displayOrder)).toEqual([1, 2]);
    expect(res.body.data.product.brand.id).toBe(brandId);
    expect(res.body.data.product.category.id).toBe(categoryId);
    expect(typeof res.body.data.product.stockStatus).toBe('string');
    expect(res.body.data.product.ratingSummary).toMatchObject({
      averageRating: 0,
      totalReviews: 0,
    });
  });

  test('KE-039: GET /products/:id returns 404 for inactive or missing product', async () => {
    const suffix = Date.now();
    const inactive = await prisma.product.create({
      data: {
        productName: `Inactive Detail ${suffix}`,
        sku: `SKU-INACT-${suffix}`,
        price: 150,
        isActive: false,
        categoryId,
        brandId,
      },
    });
    createdProductIds.push(inactive.id);

    const inactiveRes = await request(app).get(`/products/${inactive.id}`);
    expect(inactiveRes.statusCode).toBe(404);
    expect(inactiveRes.body.success).toBe(false);

    const missingRes = await request(app).get('/products/999999999');
    expect(missingRes.statusCode).toBe(404);
    expect(missingRes.body.success).toBe(false);
  });

  test('KE-040: returns active products from the same category and excludes the product itself', async () => {
    const suffix = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const otherCategory = await prisma.category.create({
      data: {
        categoryName: `Rel Other Cat ${suffix}`,
        isActive: true,
      },
    });

    const mainProduct = await prisma.product.create({
      data: {
        productName: `Main Product ${suffix}`,
        sku: `SKU-REL-MAIN-${suffix}`,
        price: 200,
        isActive: true,
        categoryId,
        brandId,
      },
    });
    createdProductIds.push(mainProduct.id);

    const sameCategoryActiveProduct = await prisma.product.create({
      data: {
        productName: `Related Active ${suffix}`,
        sku: `SKU-REL-ACT-${suffix}`,
        price: 220,
        isActive: true,
        categoryId,
        brandId,
      },
    });
    createdProductIds.push(sameCategoryActiveProduct.id);

    const sameCategoryInactiveProduct = await prisma.product.create({
      data: {
        productName: `Related Inactive ${suffix}`,
        sku: `SKU-REL-INACT-${suffix}`,
        price: 240,
        isActive: false,
        categoryId,
        brandId,
      },
    });
    createdProductIds.push(sameCategoryInactiveProduct.id);

    const otherCategoryProduct = await prisma.product.create({
      data: {
        productName: `Different Cat ${suffix}`,
        sku: `SKU-REL-DIFF-${suffix}`,
        price: 180,
        isActive: true,
        categoryId: otherCategory.id,
        brandId,
      },
    });
    createdProductIds.push(otherCategoryProduct.id);

    const res = await request(app).get(`/products/${mainProduct.id}/related`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.items)).toBe(true);

    const returnedIds = res.body.data.items.map((item) => item.id);
    expect(returnedIds).toContain(sameCategoryActiveProduct.id);
    expect(returnedIds).not.toContain(mainProduct.id);
    expect(returnedIds).not.toContain(sameCategoryInactiveProduct.id);
    expect(returnedIds).not.toContain(otherCategoryProduct.id);

    await prisma.productImage.deleteMany({ where: { productId: otherCategoryProduct.id } });
    await prisma.review.deleteMany({ where: { productId: otherCategoryProduct.id } });
    await prisma.product.deleteMany({ where: { id: otherCategoryProduct.id } });
    createdProductIds.splice(createdProductIds.indexOf(otherCategoryProduct.id), 1);
    await prisma.category.deleteMany({ where: { id: otherCategory.id } });
  });

  test('KE-040: returns 404 when product does not exist or is inactive', async () => {
    const suffix = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const inactiveProduct = await prisma.product.create({
      data: {
        productName: `Inactive Related ${suffix}`,
        sku: `SKU-REL-404-${suffix}`,
        price: 150,
        isActive: false,
        categoryId,
        brandId,
      },
    });
    createdProductIds.push(inactiveProduct.id);

    const missingRes = await request(app).get('/products/999999999/related');
    expect(missingRes.statusCode).toBe(404);
    expect(missingRes.body.success).toBe(false);

    const inactiveRes = await request(app).get(`/products/${inactiveProduct.id}/related`);
    expect(inactiveRes.statusCode).toBe(404);
    expect(inactiveRes.body.success).toBe(false);
  });
});
