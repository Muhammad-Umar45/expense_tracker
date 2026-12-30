const request = require('supertest');
const bcrypt = require('bcryptjs');
const OTPAuth = require('otpauth');
const createApp = require('../src/app');
const User = require('../src/models/User');
const { decrypt } = require('../src/utils/encrypt');

process.env.MFA_ENCRYPTION_KEY = 'a'.repeat(64); // test value only

const login = { email: 'a@example.com', password: 'correct-password' };
let user;

// One fake user kept in memory, so these tests run without MongoDB
beforeEach(() => {
  user = { _id: 'user1', email: login.email, passwordHash: bcrypt.hashSync(login.password, 4) };
  const query = () => ({ select: () => Promise.resolve(user) });
  jest.spyOn(User, 'findOne').mockImplementation(query);
  jest.spyOn(User, 'findById').mockImplementation(query);
  jest.spyOn(User, 'updateOne').mockImplementation(async (filter, changes) => {
    const step = changes.mfaLastStep;
    if (step !== undefined && user.mfaLastStep >= step) return { modifiedCount: 0 };
    Object.assign(user, changes);
    return { modifiedCount: 1 };
  });
});
afterEach(() => jest.restoreAllMocks());

const codeFor = (secret) =>
  new OTPAuth.TOTP({ secret: OTPAuth.Secret.fromBase32(secret) }).generate();

async function passPassword(app) {
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send(login);
  return agent;
}

async function enroll(app) {
  const agent = await passPassword(app);
  const { body } = await agent.post('/api/mfa/setup');
  return { agent, secret: body.secret, qrCode: body.qrCode };
}

test('MFA routes need the password step first', async () => {
  const res = await request(createApp()).post('/api/mfa/setup');
  expect(res.status).toBe(401);
});

test('setup gives a QR code and stores the secret encrypted', async () => {
  const { secret, qrCode } = await enroll(createApp());
  expect(qrCode).toMatch(/^data:image\/png;base64,/);
  expect(user.mfaSecret).not.toContain(secret);
  expect(decrypt(user.mfaSecret)).toBe(secret);
});

test('a correct code completes the login', async () => {
  const { agent, secret } = await enroll(createApp());
  const res = await agent.post('/api/mfa/verify').send({ code: codeFor(secret) });
  expect(res.body).toEqual({ status: 'authenticated' });
  expect(user.mfaEnabled).toBe(true);
  expect((await agent.get('/api/auth/me')).body.status).toBe('authenticated');
});

test('a wrong code is rejected', async () => {
  const { agent, secret } = await enroll(createApp());
  const wrong = codeFor(secret) === '000000' ? '111111' : '000000';
  const res = await agent.post('/api/mfa/verify').send({ code: wrong });
  expect(res.status).toBe(401);
  expect((await agent.get('/api/auth/me')).body.status).toBe('mfa_setup_required');
});

test('the same code cannot be used twice', async () => {
  const app = createApp();
  const { agent, secret } = await enroll(app);
  const code = codeFor(secret);
  await agent.post('/api/mfa/verify').send({ code });
  const second = await passPassword(app);
  const res = await second.post('/api/mfa/verify').send({ code });
  expect(res.status).toBe(401);
});

test('MFA cannot be set up again once enabled', async () => {
  const app = createApp();
  await enroll(app);
  user.mfaEnabled = true;
  const agent = await passPassword(app);
  expect((await agent.post('/api/mfa/setup')).status).toBe(409);
});

test('wrong codes are rate limited per account', async () => {
  const { agent } = await enroll(createApp());
  for (let i = 0; i < 5; i += 1) await agent.post('/api/mfa/verify').send({ code: 'abc' });
  const res = await agent.post('/api/mfa/verify').send({ code: 'abc' });
  expect(res.status).toBe(429);
});
