const request = require('supertest');
const app = require('../src/app');
const { prisma } = require('../src/config/prisma');

async function loginAs(email, password) {
  const res = await request(app).post('/auth/login').send({ email, password });
  return res.headers['set-cookie'];
}

describe('Create product endpoint (KE-043)', () => {
  let ownerEmail;
  let customerEmail;
  const password = 'Password123';
  let ownerCookies;
  let customerCookies;
  let category;
  let brand;
  let warehouse;
  const createdProductIds = [];

  beforeAll(async () => {
    const suffix = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    ownerEmail = `create_prod_owner_${suffix}@lurnexa.test`;
    customerEmail = `create_prod_cust_${suffix}@lurnexa.test`;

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
      firstName: 'Customer',
      lastName: 'User',
      email: customerEmail,
      password,
    });
    customerCookies = await loginAs(customerEmail, password);

    category = await prisma.category.create({
      data: {
        categoryName: `Create Prod Cat ${suffix}`,
        isActive: true,
      },
    });

    brand = await prisma.brand.create({
      data: {
        brandName: `Create Prod Brand ${suffix}`,
        isActive: true,
      },
    });

    warehouse = await prisma.inventory.create({
      data: {
        inventoryName: `Main Warehouse ${suffix}`,
        address: 'Cairo',
      },
    });
  });

  afterAll(async () => {
    if (createdProductIds.length > 0) {
      await prisma.productImage.deleteMany({
        where: { productId: { in: createdProductIds } },
      });
      await prisma.itemInventory.deleteMany({
        where: { productId: { in: createdProductIds } },
      });
      await prisma.product.deleteMany({
        where: { id: { in: createdProductIds } },
      });
    }

    if (warehouse?.id) {
      await prisma.inventory.deleteMany({ where: { id: warehouse.id } });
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

  test('KE-043: StoreOwner creates product with CreatedBy and initial stock in one transaction', async () => {
    const suffix = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const sku = `SKU-CREATE-${suffix}`;

    const res = await request(app)
      .post('/admin/products')
      .set('Cookie', ownerCookies)
      .send({
        productName: `Composite Kit ${suffix}`,
        description: 'Dental composite kit',
        sku,
        price: 175.5,
        categoryId: category.id,
        brandId: brand.id,
        inventoryId: warehouse.id,
        quantityInStock: 30,
        reorderLevel: 5,
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    const created = res.body.data.product;
    createdProductIds.push(created.id);

    expect(created.sku).toBe(sku);
    expect(created.createdBy).toBeTruthy();
    expect(created.stockQuantity).toBe(30);
    expect(created.inventory).toMatchObject({
      productId: created.id,
      inventoryId: warehouse.id,
      quantityInStock: 30,
      reorderLevel: 5,
    });
  });

  test('KE-043: rejects non-positive price with 400 and duplicate SKU with 409', async () => {
    const suffix = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const dupSku = `SKU-DUP-${suffix}`;

    const first = await request(app)
      .post('/admin/products')
      .set('Cookie', ownerCookies)
      .send({
        productName: `First Item ${suffix}`,
        sku: dupSku,
        price: 50,
        categoryId: category.id,
        brandId: brand.id,
      });
    expect(first.statusCode).toBe(201);
    createdProductIds.push(first.body.data.product.id);

    const dupRes = await request(app)
      .post('/admin/products')
      .set('Cookie', ownerCookies)
      .send({
        productName: `Second Item ${suffix}`,
        sku: dupSku,
        price: 75,
        categoryId: category.id,
        brandId: brand.id,
      });
    expect(dupRes.statusCode).toBe(409);

    const badPriceRes = await request(app)
      .post('/admin/products')
      .set('Cookie', ownerCookies)
      .send({
        productName: `Bad Price Item ${suffix}`,
        sku: `SKU-BAD-${suffix}`,
        price: 0,
        categoryId: category.id,
        brandId: brand.id,
      });
    expect(badPriceRes.statusCode).toBe(400);

    const forbiddenRes = await request(app)
      .post('/admin/products')
      .set('Cookie', customerCookies)
      .send({
        productName: `Forbidden Item ${suffix}`,
        sku: `SKU-FORB-${suffix}`,
        price: 100,
        categoryId: category.id,
        brandId: brand.id,
      });
    expect(forbiddenRes.statusCode).toBe(403);
  });
});
