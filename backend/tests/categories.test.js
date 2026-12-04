const request = require('supertest');
const app = require('../src/app');
const { prisma } = require('../src/config/prisma');

describe('Public categories (KE-035)', () => {
  const createdCategoryIds = [];

  afterEach(async () => {
    if (createdCategoryIds.length > 0) {
      await prisma.category.deleteMany({
        where: { id: { in: createdCategoryIds } },
      });
      createdCategoryIds.length = 0;
    }
  });

  test('KE-035: GET /categories returns only active categories and GET /categories/:slug returns active category', async () => {
    const suffix = Date.now();
    const activeCat = await prisma.category.create({
      data: {
        categoryName: `Dental Tools ${suffix}`,
        description: 'Active dental category',
        isActive: true,
      },
    });
    createdCategoryIds.push(activeCat.id);

    const inactiveCat = await prisma.category.create({
      data: {
        categoryName: `Hidden Tools ${suffix}`,
        description: 'Inactive dental category',
        isActive: false,
      },
    });
    createdCategoryIds.push(inactiveCat.id);

    const listRes = await request(app).get('/categories');
    expect(listRes.statusCode).toBe(200);
    expect(listRes.body.success).toBe(true);
    expect(Array.isArray(listRes.body.data.categories)).toBe(true);

    const returnedIds = listRes.body.data.categories.map((c) => c.id);
    expect(returnedIds).toContain(activeCat.id);
    expect(returnedIds).not.toContain(inactiveCat.id);

    const expectedSlug = `dental-tools-${suffix}`;
    const detailRes = await request(app).get(`/categories/${expectedSlug}`);
    expect(detailRes.statusCode).toBe(200);
    expect(detailRes.body.success).toBe(true);
    expect(detailRes.body.data.category.id).toBe(activeCat.id);
    expect(detailRes.body.data.category.slug).toBe(expectedSlug);
  });

  test('KE-035: GET /categories/:slug returns 404 for inactive or non-existent category', async () => {
    const suffix = Date.now();
    const inactiveCat = await prisma.category.create({
      data: {
        categoryName: `Archived Equipment ${suffix}`,
        isActive: false,
      },
    });
    createdCategoryIds.push(inactiveCat.id);

    const inactiveRes = await request(app).get(`/categories/archived-equipment-${suffix}`);
    expect(inactiveRes.statusCode).toBe(404);
    expect(inactiveRes.body.success).toBe(false);

    const missingRes = await request(app).get('/categories/non-existent-category-999');
    expect(missingRes.statusCode).toBe(404);
    expect(missingRes.body.success).toBe(false);
  });
});
