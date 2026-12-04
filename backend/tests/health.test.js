const request = require('supertest');
const app = require('../src/app');

describe('Health endpoint test setup', () => {
  test('GET /health returns 200 and connected database', async () => {
    const res = await request(app).get('/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.database).toBe('connected');
  });

  test('GET /non-existent-route returns 404', async () => {
    const res = await request(app).get('/non-existent-route');
    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
