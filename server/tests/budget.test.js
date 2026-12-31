const request = require('supertest');
const bcrypt = require('bcryptjs');
const OTPAuth = require('otpauth');
const createApp = require('../src/app');
const User = require('../src/models/User');
const { encrypt } = require('../src/utils/encrypt');

process.env.MFA_ENCRYPTION_KEY = 'a'.repeat(64); // test value only

const login = { email: 'a@example.com', password: 'correct-password' };
const secret = new OTPAuth.Secret({ size: 20 }).base32;

beforeEach(() => {
  const user = {
    _id: 'user1',
    email: login.email,
    passwordHash: bcrypt.hashSync(login.password, 4),
    mfaSecret: encrypt(secret),
    mfaEnabled: true,
    monthlyBudget: 500000,
  };
  const query = () => ({ select: () => Promise.resolve(user) });
  jest.spyOn(User, 'findOne').mockImplementation(query);
  jest.spyOn(User, 'findById').mockImplementation(query);
  jest.spyOn(User, 'updateOne').mockResolvedValue({ modifiedCount: 1 });
});
afterEach(() => jest.restoreAllMocks());

async function fullLogin() {
  const agent = request.agent(createApp());
  await agent.post('/api/auth/login').send(login);
  const code = new OTPAuth.TOTP({ secret: OTPAuth.Secret.fromBase32(secret) }).generate();
  await agent.post('/api/mfa/verify').send({ code });
  return agent;
}

test('budget needs a login', async () => {
  expect((await request(createApp()).get('/api/budget')).status).toBe(401);
});

test('returns my budget', async () => {
  const agent = await fullLogin();
  expect((await agent.get('/api/budget')).body).toEqual({ budget: 500000 });
});

test('saves the budget in paisa for the logged-in user', async () => {
  const agent = await fullLogin();
  const res = await agent.put('/api/budget').send({ amount: '20000' });
  expect(res.body).toEqual({ budget: 2000000 });
  expect(User.updateOne).toHaveBeenLastCalledWith({ _id: 'user1' }, { monthlyBudget: 2000000 });
});

test('an empty value removes the budget', async () => {
  const agent = await fullLogin();
  expect((await agent.put('/api/budget').send({ amount: '' })).body).toEqual({ budget: 0 });
});

test.each(['-1', '0', 'abc'])('rejects a budget of %s', async (amount) => {
  const agent = await fullLogin();
  expect((await agent.put('/api/budget').send({ amount })).status).toBe(400);
});
