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

  test('KE-036: StoreOwner can list, create, and update categories, while non-StoreOwner gets 403', async () => {
    const suffix = Date.now();
    const ownerEmail = `cat_owner_${suffix}@lurnexa.test`;
    const customerEmail = `cat_cust_${suffix}@lurnexa.test`;
    const password = 'Password123';

    await request(app).post('/auth/register').send({
      name: 'Cat Owner',
      email: ownerEmail,
      password,
    });
    let ownerRole = await prisma.role.findFirst({ where: { roleName: 'StoreOwner' } });
    if (!ownerRole) {
      ownerRole = await prisma.role.create({ data: { roleName: 'StoreOwner' } });
    }
    await prisma.user.update({
      where: { email: ownerEmail },
      data: { roleId: ownerRole.id },
    });
    const ownerLogin = await request(app).post('/auth/login').send({
      email: ownerEmail,
      password,
    });
    const ownerCookies = ownerLogin.headers['set-cookie'];

    const createRes = await request(app)
      .post('/admin/categories')
      .set('Cookie', ownerCookies)
      .send({
        categoryName: `Admin Cat ${suffix}`,
        description: 'Created by StoreOwner',
        isActive: true,
      });

    expect(createRes.statusCode).toBe(201);
    expect(createRes.body.success).toBe(true);
    const createdId = createRes.body.data.category.id;
    createdCategoryIds.push(createdId);

    const listRes = await request(app)
      .get('/admin/categories')
      .set('Cookie', ownerCookies)
      .query({ search: `Admin Cat ${suffix}` });

    expect(listRes.statusCode).toBe(200);
    expect(listRes.body.data.categories.some((c) => c.id === createdId)).toBe(true);

    const patchRes = await request(app)
      .patch(`/admin/categories/${createdId}`)
      .set('Cookie', ownerCookies)
      .send({
        categoryName: `Admin Cat Updated ${suffix}`,
        isActive: false,
      });

    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.body.data.category.categoryName).toBe(`Admin Cat Updated ${suffix}`);
    expect(patchRes.body.data.category.isActive).toBe(false);

    // Non-StoreOwner rejected with 403
    await request(app).post('/auth/register').send({
      name: 'Cat Customer',
      email: customerEmail,
      password,
    });
    const custLogin = await request(app).post('/auth/login').send({
      email: customerEmail,
      password,
    });
    const forbiddenRes = await request(app)
      .get('/admin/categories')
      .set('Cookie', custLogin.headers['set-cookie']);

    expect(forbiddenRes.statusCode).toBe(403);
    expect(forbiddenRes.body.success).toBe(false);

    await prisma.user.deleteMany({
      where: { email: { in: [ownerEmail, customerEmail] } },
    });
  });

  test('KE-036: StoreOwner can upload category image via multipart/form-data', async () => {
    const suffix = Date.now();
    const ownerEmail = `cat_img_owner_${suffix}@lurnexa.test`;
    const password = 'Password123';

    await request(app).post('/auth/register').send({
      name: 'Cat Image Owner',
      email: ownerEmail,
      password,
    });
    let ownerRole = await prisma.role.findFirst({ where: { roleName: 'StoreOwner' } });
    if (!ownerRole) {
      ownerRole = await prisma.role.create({ data: { roleName: 'StoreOwner' } });
    }
    await prisma.user.update({
      where: { email: ownerEmail },
      data: { roleId: ownerRole.id },
    });
    const ownerLogin = await request(app).post('/auth/login').send({
      email: ownerEmail,
      password,
    });
    const ownerCookies = ownerLogin.headers['set-cookie'];

    const fakePngBuffer = Buffer.from(
      '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
      'hex'
    );

    const res = await request(app)
      .post('/admin/categories')
      .set('Cookie', ownerCookies)
      .field('categoryName', `Uploaded Cat ${suffix}`)
      .field('isActive', 'true')
      .attach('image', fakePngBuffer, {
        filename: 'test-cat.png',
        contentType: 'image/png',
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.category.imageUrl).toMatch(/^\/uploads\/categories\/cat-.*\.png$/);

    createdCategoryIds.push(res.body.data.category.id);
    await prisma.user.deleteMany({ where: { email: ownerEmail } });
  });
});
