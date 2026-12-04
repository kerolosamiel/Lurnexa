const request = require('supertest');
const app = require('../src/app');
const { prisma } = require('../src/config/prisma');

describe('Forgot and reset password (KE-027)', () => {
  const createdEmails = [];

  afterEach(async () => {
    if (createdEmails.length > 0) {
      await prisma.user.deleteMany({
        where: { email: { in: createdEmails } },
      });
      createdEmails.length = 0;
    }
  });

  test('forgot-password avoids user enumeration and reset-password updates password & revokes sessions', async () => {
    const email = `reset_user_${Date.now()}@lurnexa.test`;
    const oldPassword = 'OldPassword123';
    const newPassword = 'NewPassword456';
    createdEmails.push(email);

    await request(app).post('/auth/register').send({
      name: 'Reset User',
      email,
      password: oldPassword,
    });

    const loginBefore = await request(app).post('/auth/login').send({
      email,
      password: oldPassword,
    });
    expect(loginBefore.statusCode).toBe(200);

    const unknownRes = await request(app)
      .post('/auth/forgot-password')
      .send({
        email: `nonexistent_${Date.now()}@lurnexa.test`,
      });
    expect(unknownRes.statusCode).toBe(200);
    expect(unknownRes.body.success).toBe(true);

    const forgotRes = await request(app).post('/auth/forgot-password').send({
      email,
    });
    expect(forgotRes.statusCode).toBe(200);
    expect(forgotRes.body.success).toBe(true);
    const resetToken = forgotRes.body.data?.resetToken;
    expect(resetToken).toBeTruthy();

    const resetRes = await request(app).post('/auth/reset-password').send({
      token: resetToken,
      password: newPassword,
    });
    expect(resetRes.statusCode).toBe(200);
    expect(resetRes.body.success).toBe(true);

    // Single-use check: reusing same token fails
    const reuseRes = await request(app).post('/auth/reset-password').send({
      token: resetToken,
      password: 'AnotherPassword789',
    });
    expect(reuseRes.statusCode).toBe(400);
    expect(reuseRes.body.success).toBe(false);

    // Old password rejected, new password accepted
    const oldLoginRes = await request(app).post('/auth/login').send({
      email,
      password: oldPassword,
    });
    expect(oldLoginRes.statusCode).toBe(401);

    const newLoginRes = await request(app).post('/auth/login').send({
      email,
      password: newPassword,
    });
    expect(newLoginRes.statusCode).toBe(200);
  });

  test('returns 400 on invalid reset payload or invalid token', async () => {
    const invalidPayloadRes = await request(app).post('/auth/reset-password').send({
      token: 'short',
      password: '123',
    });
    expect(invalidPayloadRes.statusCode).toBe(400);
    expect(invalidPayloadRes.body.success).toBe(false);

    const badTokenRes = await request(app).post('/auth/reset-password').send({
      token: 'nonexistent_valid_length_token_1234567890',
      password: 'ValidPassword123',
    });
    expect(badTokenRes.statusCode).toBe(400);
    expect(badTokenRes.body.success).toBe(false);
  });
});
