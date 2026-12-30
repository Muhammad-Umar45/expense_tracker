const request = require('supertest');
const createApp = require('../src/app');

const app = createApp();

test('health check returns ok', async () => {
  const res = await request(app).get('/api/health');
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ status: 'ok', database: 'disconnected' });
});

test('unknown API route returns 404', async () => {
  const res = await request(app).get('/api/nope');
  expect(res.status).toBe(404);
});
