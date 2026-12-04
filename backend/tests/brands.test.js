const request = require('supertest');
const app = require('../src/app');
const { prisma } = require('../src/config/prisma');

describe('Brands endpoints (KE-037)', () => {
  const createdBrandIds = [];

  afterEach(async () => {
    if (createdBrandIds.length > 0) {
      await prisma.brand.deleteMany({
        where: { id: { in: createdBrandIds } },
      });
      createdBrandIds.length = 0;
    }
  });

  test('KE-037: StoreOwner can create, update, soft-delete brands; public GET /brands and GET /brands/:id return only active brands', async () => {
    const suffix = Date.now();
    const ownerEmail = `brand_owner_${suffix}@lurnexa.test`;
    const password = 'Password123';

    await request(app).post('/auth/register').send({
      name: 'Brand Owner',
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
    const loginRes = await request(app).post('/auth/login').send({
      email: ownerEmail,
      password,
    });
    const cookies = loginRes.headers['set-cookie'];

    const brandName = `Dentsply ${suffix}`;
    const createRes = await request(app)
      .post('/admin/brands')
      .set('Cookie', cookies)
      .send({ brandName, description: 'Dental equipment' });

    expect(createRes.statusCode).toBe(201);
    expect(createRes.body.success).toBe(true);
    const brandId = createRes.body.data.brand.id;
    createdBrandIds.push(brandId);

    // Duplicate name returns 409
    const dupRes = await request(app)
      .post('/admin/brands')
      .set('Cookie', cookies)
      .send({ brandName: brandName.toLowerCase() });
    expect(dupRes.statusCode).toBe(409);

    // Public list & detail work while active
    const publicListRes = await request(app).get('/brands');
    expect(publicListRes.statusCode).toBe(200);
    expect(publicListRes.body.data.brands.some((b) => b.id === brandId)).toBe(true);

    const publicDetailRes = await request(app).get(`/brands/${brandId}`);
    expect(publicDetailRes.statusCode).toBe(200);
    expect(publicDetailRes.body.data.brand.id).toBe(brandId);

    // PATCH update
    const updatedName = `Dentsply Updated ${suffix}`;
    const patchRes = await request(app)
      .patch(`/admin/brands/${brandId}`)
      .set('Cookie', cookies)
      .send({ brandName: updatedName });
    expect(patchRes.statusCode).toBe(200);

    // Soft DELETE
    const delRes = await request(app).delete(`/admin/brands/${brandId}`).set('Cookie', cookies);
    expect(delRes.statusCode).toBe(200);
    expect(delRes.body.data.brand.isActive).toBe(false);

    // Public detail now returns 404
    const afterDelDetail = await request(app).get(`/brands/${brandId}`);
    expect(afterDelDetail.statusCode).toBe(404);

    await prisma.user.deleteMany({ where: { email: ownerEmail } });
  });

  test('KE-037: non-StoreOwner gets 403 on admin brand endpoints', async () => {
    const suffix = Date.now();
    const customerEmail = `brand_cust_${suffix}@lurnexa.test`;
    const password = 'Password123';

    await request(app).post('/auth/register').send({
      name: 'Brand Customer',
      email: customerEmail,
      password,
    });
    const loginRes = await request(app).post('/auth/login').send({
      email: customerEmail,
      password,
    });

    const forbiddenRes = await request(app)
      .post('/admin/brands')
      .set('Cookie', loginRes.headers['set-cookie'])
      .send({ brandName: `Blocked Brand ${suffix}` });

    expect(forbiddenRes.statusCode).toBe(403);
    expect(forbiddenRes.body.success).toBe(false);

    await prisma.user.deleteMany({ where: { email: customerEmail } });
  });
});
