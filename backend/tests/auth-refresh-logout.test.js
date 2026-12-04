const request = require('supertest');
const app = require('../src/app');
const { prisma } = require('../src/config/prisma');

describe('POST /auth/refresh and POST /auth/logout (KE-023)', () => {
  const createdEmails = [];

  afterEach(async () => {
    if (createdEmails.length > 0) {
      await prisma.user.deleteMany({
        where: { email: { in: createdEmails } },
      });
      createdEmails.length = 0;
    }
  });

  test('rotates refresh token on POST /auth/refresh and clears cookies on POST /auth/logout', async () => {
    const email = `session_${Date.now()}@lurnexa.test`;
    const password = 'StrongPassword123';
    createdEmails.push(email);

    await request(app).post('/auth/register').send({
      name: 'Session Doctor',
      email,
      password,
    });

    const loginRes = await request(app).post('/auth/login').send({
      email,
      password,
    });
    expect(loginRes.statusCode).toBe(200);

    const loginCookies = loginRes.headers['set-cookie'];
    expect(loginCookies).toBeTruthy();

    const refreshRes = await request(app).post('/auth/refresh').set('Cookie', loginCookies);

    expect(refreshRes.statusCode).toBe(200);
    expect(refreshRes.body.success).toBe(true);
    expect(refreshRes.body.data.user.email).toBe(email);
    expect(refreshRes.headers['set-cookie']).toBeTruthy();

    const logoutRes = await request(app)
      .post('/auth/logout')
      .set('Cookie', refreshRes.headers['set-cookie']);

    expect(logoutRes.statusCode).toBe(200);
    expect(logoutRes.body.success).toBe(true);

    const logoutCookies = Array.isArray(logoutRes.headers['set-cookie'])
      ? logoutRes.headers['set-cookie'].join('; ')
      : String(logoutRes.headers['set-cookie'] || '');
    expect(logoutCookies).toContain('accessToken=');
    expect(logoutCookies).toContain('refreshToken=');
  });

  test('returns 401 when refresh token is missing or invalid', async () => {
    const missingRes = await request(app).post('/auth/refresh');
    expect(missingRes.statusCode).toBe(401);
    expect(missingRes.body.success).toBe(false);

    const invalidRes = await request(app)
      .post('/auth/refresh')
      .set('Cookie', ['refreshToken=invalid.token.value']);
    expect(invalidRes.statusCode).toBe(401);
    expect(invalidRes.body.success).toBe(false);
  });
});
