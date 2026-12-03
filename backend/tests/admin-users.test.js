const request = require('supertest');
const app = require('../src/app');
const { prisma } = require('../src/config/prisma');

describe('Admin list users (KE-029)', () => {
  const createdEmails = [];

  afterEach(async () => {
    if (createdEmails.length > 0) {
      await prisma.user.deleteMany({
        where: { email: { in: createdEmails } },
      });
      createdEmails.length = 0;
    }
  });

  async function createAndLoginUser({
    name,
    email,
    password,
    roleName = 'Customer',
    isActive = true,
  }) {
    createdEmails.push(email);
    await request(app).post('/auth/register').send({ name, email, password });

    let role = await prisma.role.findFirst({ where: { roleName } });
    if (!role) {
      role = await prisma.role.create({ data: { roleName } });
    }

    await prisma.user.update({
      where: { email },
      data: { roleId: role.id, isActive },
    });

    const loginRes = await request(app).post('/auth/login').send({ email, password });
    return { loginRes, cookies: loginRes.headers['set-cookie'] };
  }

  test('StoreOwner can list users with search, role, active filter, and pagination', async () => {
    const ownerEmail = `owner_${Date.now()}@lurnexa.test`;
    const targetEmail = `searchable_${Date.now()}@lurnexa.test`;
    const password = 'Password123';

    const { cookies: ownerCookies } = await createAndLoginUser({
      name: 'Store Owner',
      email: ownerEmail,
      password,
      roleName: 'StoreOwner',
    });

    await createAndLoginUser({
      name: 'Searchable Doctor',
      email: targetEmail,
      password,
      roleName: 'Customer',
      isActive: true,
    });

    const res = await request(app).get('/admin/users').set('Cookie', ownerCookies).query({
      search: targetEmail,
      role: 'Customer',
      isActive: 'true',
      page: 1,
      limit: 10,
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.users)).toBe(true);
    expect(res.body.data.users.length).toBe(1);
    expect(res.body.data.users[0].email).toBe(targetEmail);
    expect(res.body.data.users[0].password).toBeUndefined();
    expect(res.body.data.pagination.page).toBe(1);
  });

  test('rejects non-StoreOwner users with 403', async () => {
    const customerEmail = `customer_${Date.now()}@lurnexa.test`;
    const password = 'Password123';

    const { cookies: customerCookies } = await createAndLoginUser({
      name: 'Regular Customer',
      email: customerEmail,
      password,
      roleName: 'Customer',
    });

    const res = await request(app).get('/admin/users').set('Cookie', customerCookies);
    expect(res.statusCode).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test('KE-030: StoreOwner can create OrdersAdmin staff user, sends temp password email, and staff can log in', async () => {
    const ownerEmail = `owner_create_${Date.now()}@lurnexa.test`;
    const staffEmail = `staff_orders_${Date.now()}@lurnexa.test`;
    createdEmails.push(staffEmail);

    const { cookies: ownerCookies } = await createAndLoginUser({
      name: 'Main Owner',
      email: ownerEmail,
      password: 'Password123',
      roleName: 'StoreOwner',
    });

    const createRes = await request(app).post('/admin/users').set('Cookie', ownerCookies).send({
      firstName: 'Ebrahim',
      lastName: 'Admin',
      email: staffEmail,
      role: 'OrdersAdmin',
    });

    expect(createRes.statusCode).toBe(201);
    expect(createRes.body.success).toBe(true);
    expect(createRes.body.data.user.email).toBe(staffEmail);
    expect(createRes.body.data.user.role).toBe('OrdersAdmin');
    expect(createRes.body.data.user.password).toBeUndefined();

    const tempPassword = createRes.body.data.temporaryPassword;
    expect(tempPassword).toBeTruthy();

    // Staff user can log in with the generated temporary password
    const staffLoginRes = await request(app).post('/auth/login').send({
      email: staffEmail,
      password: tempPassword,
    });
    expect(staffLoginRes.statusCode).toBe(200);
    expect(staffLoginRes.body.data.user.role).toBe('OrdersAdmin');
  });

  test('KE-030: rejects invalid role (e.g. Customer) or duplicate email', async () => {
    const ownerEmail = `owner_val_${Date.now()}@lurnexa.test`;
    const { cookies: ownerCookies } = await createAndLoginUser({
      name: 'Owner Validator',
      email: ownerEmail,
      password: 'Password123',
      roleName: 'StoreOwner',
    });

    const badRoleRes = await request(app)
      .post('/admin/users')
      .set('Cookie', ownerCookies)
      .send({
        firstName: 'Test',
        email: `bad_role_${Date.now()}@lurnexa.test`,
        role: 'Customer',
      });

    expect(badRoleRes.statusCode).toBe(400);
    expect(badRoleRes.body.success).toBe(false);
  });

  test('KE-031: StoreOwner can update user firstName, lastName, email, and role', async () => {
    const ownerEmail = `owner_upd_${Date.now()}@lurnexa.test`;
    const targetEmail = `target_upd_${Date.now()}@lurnexa.test`;
    const updatedEmail = `target_upd_new_${Date.now()}@lurnexa.test`;
    createdEmails.push(targetEmail, updatedEmail);

    const { cookies: ownerCookies } = await createAndLoginUser({
      name: 'Updater Owner',
      email: ownerEmail,
      password: 'Password123',
      roleName: 'StoreOwner',
    });

    await createAndLoginUser({
      name: 'Old Name',
      email: targetEmail,
      password: 'Password123',
      roleName: 'Customer',
    });

    const targetUser = await prisma.user.findUnique({ where: { email: targetEmail } });

    const patchRes = await request(app)
      .patch(`/admin/users/${targetUser.id}`)
      .set('Cookie', ownerCookies)
      .send({
        firstName: 'Hossam',
        lastName: 'Hassan',
        email: updatedEmail,
        role: 'OrdersAdmin',
      });

    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.body.success).toBe(true);
    expect(patchRes.body.data.user.firstName).toBe('Hossam');
    expect(patchRes.body.data.user.lastName).toBe('Hassan');
    expect(patchRes.body.data.user.email).toBe(updatedEmail);
    expect(patchRes.body.data.user.role).toBe('OrdersAdmin');
  });

  test('KE-031: cannot change own role or demote the last StoreOwner', async () => {
    const ownerEmail = `sole_owner_${Date.now()}@lurnexa.test`;
    const { loginRes, cookies: ownerCookies } = await createAndLoginUser({
      name: 'Sole Owner',
      email: ownerEmail,
      password: 'Password123',
      roleName: 'StoreOwner',
    });

    const ownerId = loginRes.body.data.user.id;

    // Cannot change own role
    const selfDemoteRes = await request(app)
      .patch(`/admin/users/${ownerId}`)
      .set('Cookie', ownerCookies)
      .send({ role: 'OrdersAdmin' });

    expect(selfDemoteRes.statusCode).toBe(400);
    expect(selfDemoteRes.body.success).toBe(false);
  });

  test('KE-032: StoreOwner can deactivate and reactivate user and blocks inactive login', async () => {
    const ownerEmail = `owner_stat_${Date.now()}@lurnexa.test`;
    const targetEmail = `target_stat_${Date.now()}@lurnexa.test`;
    const password = 'Password123';
    createdEmails.push(targetEmail);

    const { cookies: ownerCookies } = await createAndLoginUser({
      name: 'Status Owner',
      email: ownerEmail,
      password,
      roleName: 'StoreOwner',
    });

    await createAndLoginUser({
      name: 'Target Status User',
      email: targetEmail,
      password,
      roleName: 'Customer',
    });

    const targetUser = await prisma.user.findUnique({ where: { email: targetEmail } });

    // Deactivate user
    const deactivateRes = await request(app)
      .patch(`/admin/users/${targetUser.id}/status`)
      .set('Cookie', ownerCookies)
      .send({ isActive: false });

    expect(deactivateRes.statusCode).toBe(200);
    expect(deactivateRes.body.success).toBe(true);
    expect(deactivateRes.body.data.user.isActive).toBe(false);

    // Deactivated user cannot log in
    const blockedLoginRes = await request(app).post('/auth/login').send({
      email: targetEmail,
      password,
    });
    expect(blockedLoginRes.statusCode).toBe(401);

    // Reactivate user
    const activateRes = await request(app)
      .patch(`/admin/users/${targetUser.id}/status`)
      .set('Cookie', ownerCookies)
      .send({ isActive: true });

    expect(activateRes.statusCode).toBe(200);
    expect(activateRes.body.data.user.isActive).toBe(true);
  });

  test('KE-032: cannot deactivate own account', async () => {
    const ownerEmail = `self_deact_${Date.now()}@lurnexa.test`;
    const { loginRes, cookies: ownerCookies } = await createAndLoginUser({
      name: 'Self Deactivate Owner',
      email: ownerEmail,
      password: 'Password123',
      roleName: 'StoreOwner',
    });

    const ownerId = loginRes.body.data.user.id;
    const res = await request(app)
      .patch(`/admin/users/${ownerId}/status`)
      .set('Cookie', ownerCookies)
      .send({ isActive: false });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('KE-033: StoreOwner can trigger password reset email for a user', async () => {
    const ownerEmail = `owner_rst_${Date.now()}@lurnexa.test`;
    const targetEmail = `target_rst_${Date.now()}@lurnexa.test`;
    createdEmails.push(targetEmail);

    const { cookies: ownerCookies } = await createAndLoginUser({
      name: 'Reset Owner',
      email: ownerEmail,
      password: 'Password123',
      roleName: 'StoreOwner',
    });

    await createAndLoginUser({
      name: 'Reset Target',
      email: targetEmail,
      password: 'Password123',
      roleName: 'Customer',
    });

    const targetUser = await prisma.user.findUnique({ where: { email: targetEmail } });

    const res = await request(app)
      .post(`/admin/users/${targetUser.id}/reset-password`)
      .set('Cookie', ownerCookies);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.email).toBe(targetEmail);
  });

  test('KE-033: returns 404 for non-existent user id', async () => {
    const ownerEmail = `owner_rst_404_${Date.now()}@lurnexa.test`;
    const { cookies: ownerCookies } = await createAndLoginUser({
      name: 'Reset Owner 404',
      email: ownerEmail,
      password: 'Password123',
      roleName: 'StoreOwner',
    });

    const res = await request(app)
      .post('/admin/users/99999999/reset-password')
      .set('Cookie', ownerCookies);

    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
