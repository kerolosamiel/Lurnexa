const request = require('supertest');
const app = require('../src/app');
const { prisma } = require('../src/config/prisma');

async function loginAs(email, password) {
  const res = await request(app).post('/auth/login').send({ email, password });
  return res.headers['set-cookie'];
}

describe('Admin product list endpoint (KE-042)', () => {
  let ownerEmail;
  let customerEmail;
  const password = 'Password123';
  let ownerCookies;
  let customerCookies;
  let category;
  let brand;
  let activeProduct;
  let inactiveProduct;

  beforeAll(async () => {
    const suffix = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    ownerEmail = `admin_prod_owner_${suffix}@lurnexa.test`;
    customerEmail = `admin_prod_cust_${suffix}@lurnexa.test`;

    await request(app).post('/auth/register').send({
      firstName: 'Store',
      lastName: 'Owner',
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
    ownerCookies = await loginAs(ownerEmail, password);

    await request(app).post('/auth/register').send({
      firstName: 'Normal',
      lastName: 'User',
      email: customerEmail,
      password,
    });
    customerCookies = await loginAs(customerEmail, password);

    category = await prisma.category.create({
      data: {
        categoryName: `Admin Prod Cat ${suffix}`,
        description: 'Admin product list test category',
        isActive: true,
      },
    });

    brand = await prisma.brand.create({
      data: {
        brandName: `Admin Prod Brand ${suffix}`,
        isActive: true,
      },
    });

    activeProduct = await prisma.product.create({
      data: {
        productName: `Admin Active Item ${suffix}`,
        description: 'Active item for admin list',
        sku: `ADM-ACT-${suffix}`,
        price: 120,
        isActive: true,
        categoryId: category.id,
        brandId: brand.id,
      },
    });

    inactiveProduct = await prisma.product.create({
      data: {
        productName: `Admin Inactive Item ${suffix}`,
        description: 'Inactive item for admin list',
        sku: `ADM-INACT-${suffix}`,
        price: 220,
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

    await prisma.user.deleteMany({
      where: { email: { in: [ownerEmail, customerEmail].filter(Boolean) } },
    });
  });

  test('KE-042: StoreOwner gets active and inactive products with filters and pagination', async () => {
    const allRes = await request(app)
      .get('/admin/products')
      .set('Cookie', ownerCookies)
      .query({ category: String(category.id), brand: String(brand.id) });

    expect(allRes.statusCode).toBe(200);
    expect(allRes.body.success).toBe(true);
    expect(Array.isArray(allRes.body.data.items)).toBe(true);
    expect(allRes.body.data.pagination).toBeDefined();

    const ids = allRes.body.data.items.map((item) => item.id);
    expect(ids).toContain(activeProduct.id);
    expect(ids).toContain(inactiveProduct.id);

    const inactiveOnlyRes = await request(app)
      .get('/admin/products')
      .set('Cookie', ownerCookies)
      .query({ category: String(category.id), active: 'false' });

    expect(inactiveOnlyRes.statusCode).toBe(200);
    const inactiveIds = inactiveOnlyRes.body.data.items.map((item) => item.id);
    expect(inactiveIds).toContain(inactiveProduct.id);
    expect(inactiveIds).not.toContain(activeProduct.id);
  });

  test('KE-042: non-StoreOwner gets 403 on GET /admin/products', async () => {
    const res = await request(app).get('/admin/products').set('Cookie', customerCookies);

    expect(res.statusCode).toBe(403);
    expect(res.body.success).toBe(false);
  });
});
