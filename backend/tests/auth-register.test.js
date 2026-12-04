const request = require('supertest');
const app = require('../src/app');
const { prisma } = require('../src/config/prisma');
const { createUserFactory } = require('./factories');

describe('POST /auth/register (KE-021)', () => {
  const createdEmails = [];

  afterEach(async () => {
    if (createdEmails.length > 0) {
      await prisma.user.deleteMany({
        where: { email: { in: createdEmails } },
      });
      createdEmails.length = 0;
    }
  });

  test('registers a new user with Customer role and never returns password hash', async () => {
    const email = `doctor_${Date.now()}@lurnexa.test`;
    createdEmails.push(email);

    const res = await request(app).post('/auth/register').send({
      name: 'Dr. Mina Samir',
      email,
      phone: '+201012345678',
      password: 'StrongPassword123',
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe(email);
    expect(res.body.data.user.role).toBe('Customer');
    expect(res.body.data.user.password).toBeUndefined();
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  test('returns 409 when email already exists', async () => {
    const existing = await createUserFactory({
      email: `dup_${Date.now()}@lurnexa.test`,
      roleName: 'Customer',
    });
    createdEmails.push(existing.email);

    const res = await request(app).post('/auth/register').send({
      name: 'Duplicate User',
      email: existing.email,
      phone: '+201098765432',
      password: 'StrongPassword123',
    });

    expect(res.statusCode).toBe(409);
    expect(res.body.success).toBe(false);
  });

  test('returns 400 on invalid input payload', async () => {
    const res = await request(app).post('/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      phone: '12',
      password: '123',
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors).toBeTruthy();
  });
});
