const request = require('supertest');
const app = require('../src/app');
const { prisma } = require('../src/config/prisma');

describe('Profile and password change (KE-028)', () => {
  const createdEmails = [];

  afterEach(async () => {
    if (createdEmails.length > 0) {
      await prisma.user.deleteMany({
        where: { email: { in: createdEmails } },
      });
      createdEmails.length = 0;
    }
  });

  test('PATCH /users/me updates name for authenticated user', async () => {
    const email = `profile_user_${Date.now()}@lurnexa.test`;
    const password = 'Password123';
    createdEmails.push(email);

    await request(app).post('/auth/register').send({
      name: 'Initial Name',
      email,
      password,
    });

    const loginRes = await request(app).post('/auth/login').send({ email, password });
    expect(loginRes.statusCode).toBe(200);
    const cookies = loginRes.headers['set-cookie'];

    const patchRes = await request(app).patch('/users/me').set('Cookie', cookies).send({
      name: 'Updated Doctor Name',
    });

    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.body.success).toBe(true);
    expect(patchRes.body.data.user.name).toBe('Updated Doctor Name');
    expect(patchRes.body.data.user.firstName).toBe('Updated');
    expect(patchRes.body.data.user.lastName).toBe('Doctor Name');
  });

  test('PATCH /users/me/password verifies current password and updates password', async () => {
    const email = `pwd_change_${Date.now()}@lurnexa.test`;
    const oldPassword = 'OldPassword123';
    const newPassword = 'NewPassword456';
    createdEmails.push(email);

    await request(app).post('/auth/register').send({
      name: 'Password User',
      email,
      password: oldPassword,
    });

    const loginRes = await request(app).post('/auth/login').send({
      email,
      password: oldPassword,
    });
    const cookies = loginRes.headers['set-cookie'];

    const badCurrentRes = await request(app)
      .patch('/users/me/password')
      .set('Cookie', cookies)
      .send({
        currentPassword: 'WrongPassword999',
        newPassword,
      });
    expect(badCurrentRes.statusCode).toBe(400);
    expect(badCurrentRes.body.success).toBe(false);

    const changeRes = await request(app).patch('/users/me/password').set('Cookie', cookies).send({
      currentPassword: oldPassword,
      newPassword,
    });
    expect(changeRes.statusCode).toBe(200);
    expect(changeRes.body.success).toBe(true);

    const reLoginRes = await request(app).post('/auth/login').send({
      email,
      password: newPassword,
    });
    expect(reLoginRes.statusCode).toBe(200);
  });

  test('returns 401 when unauthenticated', async () => {
    const res = await request(app).patch('/users/me').send({ name: 'No Auth' });
    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });
});
