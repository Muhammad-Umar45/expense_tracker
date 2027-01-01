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
    status: 'active',
  };
  const query = () => ({ select: () => Promise.resolve(user) });
  jest.spyOn(User, 'findOne').mockImplementation(query);
  jest.spyOn(User, 'findById').mockImplementation(query);
  jest.spyOn(User, 'updateOne').mockResolvedValue({ modifiedCount: 1 });
});
afterEach(() => jest.restoreAllMocks());

test('using the app restarts the 30 minute timer', async () => {
  const agent = request.agent(createApp());
  await agent.post('/api/auth/login').send(login);
  const code = new OTPAuth.TOTP({ secret: OTPAuth.Secret.fromBase32(secret) }).generate();
  await agent.post('/api/mfa/verify').send({ code });

  const res = await agent.get('/api/budget');
  expect(res.headers['set-cookie']?.[0]).toMatch(/^sid=.*Expires=/);
});

test('the 5 minute code step is not extended', async () => {
  const agent = request.agent(createApp());
  await agent.post('/api/auth/login').send(login);

  const res = await agent.get('/api/auth/me');
  expect(res.headers['set-cookie']).toBeUndefined();
});
