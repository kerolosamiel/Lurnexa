const request = require('supertest');
const app = require('../src/app');
const { prisma } = require('../src/config/prisma');
const { hashPassword } = require('../src/utils/auth');

describe('POST /auth/login (KE-022)', () => {
  const createdEmails = [];

  afterEach(async () => {
    if (createdEmails.length > 0) {
      await prisma.user.deleteMany({
        where: { email: { in: createdEmails } },
      });
      createdEmails.length = 0;
    }
  });

  test('logs in active user, updates lastLoginAt, sets auth cookies, and returns user + role without password', async () => {
    const email = `login_active_${Date.now()}@lurnexa.test`;
    const password = 'StrongPassword123';
    createdEmails.push(email);

    await request(app).post('/auth/register').send({
      name: 'Active Doctor',
      email,
      password,
    });

    const res = await request(app).post('/auth/login').send({
      email,
      password,
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe(email);
    expect(res.body.data.user.role).toBe('Customer');
    expect(res.body.data.user.password).toBeUndefined();
    expect(res.body.data.user.lastLoginAt).toBeTruthy();

    const setCookieHeader = res.headers['set-cookie'] || [];
    const joinedCookies = Array.isArray(setCookieHeader)
      ? setCookieHeader.join('; ')
      : String(setCookieHeader);
    expect(joinedCookies).toContain('accessToken=');
    expect(joinedCookies).toContain('refreshToken=');
    expect(joinedCookies).toMatch(/HttpOnly/i);
  });

  test('returns 401 for wrong password or inactive user', async () => {
    const email = `login_inactive_${Date.now()}@lurnexa.test`;
    const password = 'StrongPassword123';
    createdEmails.push(email);

    let customerRole = await prisma.role.findFirst({ where: { roleName: 'Customer' } });
    if (!customerRole) {
      customerRole = await prisma.role.create({ data: { roleName: 'Customer' } });
    }

    await prisma.user.create({
      data: {
        roleId: customerRole.id,
        firstName: 'Inactive',
        lastName: 'User',
        email,
        password: await hashPassword(password),
        isActive: false,
      },
    });

    const wrongPassRes = await request(app).post('/auth/login').send({
      email,
      password: 'WrongPassword999',
    });
    expect(wrongPassRes.statusCode).toBe(401);
    expect(wrongPassRes.body.success).toBe(false);

    const inactiveRes = await request(app).post('/auth/login').send({
      email,
      password,
    });
    expect(inactiveRes.statusCode).toBe(401);
    expect(inactiveRes.body.success).toBe(false);
  });
});
