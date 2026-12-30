const request = require('supertest');
const bcrypt = require('bcryptjs');
const createApp = require('../src/app');
const User = require('../src/models/User');

// The database calls are faked, so these tests run without MongoDB
const fakeFind = (user) =>
  jest.spyOn(User, 'findOne').mockReturnValue({ select: () => Promise.resolve(user) });
const login = { email: 'a@example.com', password: 'correct-password' };
const savedUser = { _id: 'user1', passwordHash: bcrypt.hashSync(login.password, 4) };

afterEach(() => jest.restoreAllMocks());

test('sign-up stores a hash, not the password', async () => {
  const create = jest.spyOn(User, 'create').mockResolvedValue({ _id: 'user1' });
  const res = await request(createApp()).post('/api/auth/register').send(login);
  expect(res.status).toBe(201);
  const { passwordHash } = create.mock.calls[0][0];
  expect(passwordHash).not.toBe(login.password);
  expect(await bcrypt.compare(login.password, passwordHash)).toBe(true);
});

test('sign-up rejects a short password', async () => {
  const res = await request(createApp())
    .post('/api/auth/register')
    .send({ email: login.email, password: 'short' });
  expect(res.status).toBe(400);
});

test('sign-up rejects a duplicate email', async () => {
  jest.spyOn(User, 'create').mockRejectedValue({ code: 11000 });
  const res = await request(createApp()).post('/api/auth/register').send(login);
  expect(res.status).toBe(409);
});

test('correct password still requires MFA, and logout ends the session', async () => {
  fakeFind(savedUser);
  const agent = request.agent(createApp());

  const res = await agent.post('/api/auth/login').send(login);
  expect(res.body).toEqual({ status: 'mfa_setup_required' });
  expect((await agent.get('/api/auth/me')).body.status).toBe('mfa_setup_required');

  await agent.post('/api/auth/logout');
  expect((await agent.get('/api/auth/me')).body.status).toBe('anonymous');
});

test('wrong password is rejected', async () => {
  fakeFind(savedUser);
  const res = await request(createApp())
    .post('/api/auth/login')
    .send({ ...login, password: 'wrong-password' });
  expect(res.status).toBe(401);
});

test('non-text input is rejected', async () => {
  const res = await request(createApp())
    .post('/api/auth/login')
    .send({ email: { $ne: null }, password: 'anything-here' });
  expect(res.status).toBe(400);
});

test('repeated attempts are rate limited', async () => {
  const app = createApp();
  for (let i = 0; i < 20; i += 1) await request(app).post('/api/auth/login').send({});
  const res = await request(app).post('/api/auth/login').send({});
  expect(res.status).toBe(429);
});
