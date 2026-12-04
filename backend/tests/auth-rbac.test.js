const express = require('express');
const request = require('supertest');
const app = require('../src/app');
const { prisma } = require('../src/config/prisma');
const errorHandler = require('../src/middlewares/errorHandler');
const {
  requireAuth,
  requireRole,
  requireOwnership,
} = require('../src/middlewares/auth.middleware');

describe('Auth and RBAC middleware (KE-025)', () => {
  const createdEmails = [];

  afterEach(async () => {
    if (createdEmails.length > 0) {
      await prisma.user.deleteMany({
        where: { email: { in: createdEmails } },
      });
      createdEmails.length = 0;
    }
  });

  test('returns 401 when unauthenticated and 200 for authenticated user on protected route', async () => {
    const email = `rbac_user_${Date.now()}@lurnexa.test`;
    const password = 'StrongPassword123';
    createdEmails.push(email);

    await request(app).post('/auth/register').send({
      name: 'RBAC Customer',
      email,
      password,
    });

    const loginRes = await request(app).post('/auth/login').send({
      email,
      password,
    });

    const unauthRes = await request(app).get('/auth/me');
    expect(unauthRes.statusCode).toBe(401);
    expect(unauthRes.body.success).toBe(false);

    const authRes = await request(app)
      .get('/auth/me')
      .set('Cookie', loginRes.headers['set-cookie']);
    expect(authRes.statusCode).toBe(200);
    expect(authRes.body.success).toBe(true);
    expect(authRes.body.data.user.role).toBe('Customer');
  });

  test('enforces requireRole (403 for disallowed role) and ownership check (403 for non-owner)', async () => {
    const email = `rbac_owner_${Date.now()}@lurnexa.test`;
    const password = 'StrongPassword123';
    createdEmails.push(email);

    await request(app).post('/auth/register').send({
      name: 'Owner Test',
      email,
      password,
    });

    const loginRes = await request(app).post('/auth/login').send({
      email,
      password,
    });
    const cookies = loginRes.headers['set-cookie'];

    const miniApp = express();
    miniApp.use(express.json());
    miniApp.get('/admin-only', requireAuth, requireRole('StoreOwner'), (_req, res) => {
      res.status(200).json({ success: true, data: null, message: 'OK', errors: null });
    });
    miniApp.get(
      '/items/:ownerId',
      requireAuth,
      requireOwnership((req) => Number(req.params.ownerId)),
      (_req, res) => {
        res.status(200).json({ success: true, data: null, message: 'Owned', errors: null });
      }
    );
    miniApp.use(errorHandler);

    const forbiddenRoleRes = await request(miniApp).get('/admin-only').set('Cookie', cookies);
    expect(forbiddenRoleRes.statusCode).toBe(403);
    expect(forbiddenRoleRes.body.success).toBe(false);

    const forbiddenOwnerRes = await request(miniApp).get('/items/999999').set('Cookie', cookies);
    expect(forbiddenOwnerRes.statusCode).toBe(403);
    expect(forbiddenOwnerRes.body.success).toBe(false);
  });
});
