const request = require('supertest');
const app = require('../src/app');
const { prisma } = require('../src/config/prisma');

describe('GET /auth/me (KE-024)', () => {
  const createdEmails = [];

  afterEach(async () => {
    if (createdEmails.length > 0) {
      await prisma.user.deleteMany({
        where: { email: { in: createdEmails } },
      });
      createdEmails.length = 0;
    }
  });

  test('returns current authenticated user with role from accessToken cookie without password', async () => {
    const email = `me_user_${Date.now()}@lurnexa.test`;
    const password = 'StrongPassword123';
    createdEmails.push(email);

    await request(app).post('/auth/register').send({
      name: 'Me Doctor',
      email,
      password,
    });

    const loginRes = await request(app).post('/auth/login').send({
      email,
      password,
    });
    expect(loginRes.statusCode).toBe(200);

    const meRes = await request(app).get('/auth/me').set('Cookie', loginRes.headers['set-cookie']);

    expect(meRes.statusCode).toBe(200);
    expect(meRes.body.success).toBe(true);
    expect(meRes.body.data.user.email).toBe(email);
    expect(meRes.body.data.user.role).toBe('Customer');
    expect(meRes.body.data.user.password).toBeUndefined();
    expect(meRes.body.data.user.passwordHash).toBeUndefined();
  });

  test('returns 401 when unauthenticated or token is invalid', async () => {
    const unauthRes = await request(app).get('/auth/me');
    expect(unauthRes.statusCode).toBe(401);
    expect(unauthRes.body.success).toBe(false);

    const invalidTokenRes = await request(app)
      .get('/auth/me')
      .set('Cookie', ['accessToken=invalid.access.token']);
    expect(invalidTokenRes.statusCode).toBe(401);
    expect(invalidTokenRes.body.success).toBe(false);
  });
});
