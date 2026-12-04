const request = require('supertest');
const app = require('../src/app');
const { prisma } = require('../src/config/prisma');

describe('Roles lookup (KE-034)', () => {
  const createdEmails = [];

  afterEach(async () => {
    if (createdEmails.length > 0) {
      await prisma.user.deleteMany({
        where: { email: { in: createdEmails } },
      });
      createdEmails.length = 0;
    }
  });

  async function loginWithRole({ email, password, roleName }) {
    createdEmails.push(email);
    await request(app).post('/auth/register').send({
      name: 'Role Test User',
      email,
      password,
    });

    let role = await prisma.role.findFirst({ where: { roleName } });
    if (!role) {
      role = await prisma.role.create({ data: { roleName } });
    }

    await prisma.user.update({
      where: { email },
      data: { roleId: role.id },
    });

    const loginRes = await request(app).post('/auth/login').send({ email, password });
    return loginRes.headers['set-cookie'];
  }

  test('KE-034: StoreOwner gets staff roles (StoreOwner and OrdersAdmin)', async () => {
    const ownerEmail = `roles_owner_${Date.now()}@lurnexa.test`;
    const cookies = await loginWithRole({
      email: ownerEmail,
      password: 'Password123',
      roleName: 'StoreOwner',
    });

    const res = await request(app).get('/roles').set('Cookie', cookies);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.roles)).toBe(true);

    const roleNames = res.body.data.roles.map((r) => r.roleName);
    expect(roleNames).toContain('StoreOwner');
    expect(roleNames).toContain('OrdersAdmin');
    expect(roleNames).not.toContain('Customer');
  });

  test('KE-034: rejects non-StoreOwner users with 403', async () => {
    const customerEmail = `roles_customer_${Date.now()}@lurnexa.test`;
    const cookies = await loginWithRole({
      email: customerEmail,
      password: 'Password123',
      roleName: 'Customer',
    });

    const res = await request(app).get('/roles').set('Cookie', cookies);
    expect(res.statusCode).toBe(403);
    expect(res.body.success).toBe(false);
  });
});
