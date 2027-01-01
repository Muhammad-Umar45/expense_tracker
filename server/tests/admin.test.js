const request = require('supertest');
const bcrypt = require('bcryptjs');
const OTPAuth = require('otpauth');
const createApp = require('../src/app');
const User = require('../src/models/User');
const Plan = require('../src/models/Plan');
const Expense = require('../src/models/Expense');
const AuditLog = require('../src/models/AuditLog');
const { encrypt } = require('../src/utils/encrypt');

process.env.MFA_ENCRYPTION_KEY = 'a'.repeat(64); // test value only

const login = { email: 'a@example.com', password: 'correct-password' };
const secret = new OTPAuth.Secret({ size: 20 }).base32;
const otherId = '507f1f77bcf86cd799439011';
let user;

beforeEach(() => {
  user = {
    _id: 'user1',
    email: login.email,
    passwordHash: bcrypt.hashSync(login.password, 4),
    mfaSecret: encrypt(secret),
    mfaEnabled: true,
    role: 'customer',
    status: 'active',
  };
  const query = () => ({ select: () => Promise.resolve(user) });
  jest.spyOn(User, 'findOne').mockImplementation(query);
  jest.spyOn(User, 'findById').mockImplementation(query);
  jest.spyOn(User, 'updateOne').mockResolvedValue({ modifiedCount: 1, matchedCount: 1 });
  jest.spyOn(User, 'find').mockReturnValue({ sort: () => ({ limit: () => Promise.resolve([]) }) });
  jest.spyOn(User, 'countDocuments').mockImplementation(async (filter) => (filter ? 1 : 5));
  jest
    .spyOn(User, 'findOneAndUpdate')
    .mockReturnValue({ select: () => Promise.resolve({ email: 'other@example.com' }) });
  jest.spyOn(AuditLog, 'create').mockResolvedValue({});
});
beforeEach(() => {
  jest.spyOn(Plan, 'find').mockResolvedValue([]);
  jest.spyOn(Expense, 'countDocuments').mockResolvedValue(0);
});
afterEach(() => jest.restoreAllMocks());

async function fullLogin(role = 'customer') {
  user.role = role;
  const agent = request.agent(createApp());
  await agent.post('/api/auth/login').send(login);
  const code = new OTPAuth.TOTP({ secret: OTPAuth.Secret.fromBase32(secret) }).generate();
  await agent.post('/api/mfa/verify').send({ code });
  return agent;
}

const suspend = (agent, id = otherId) =>
  agent.patch(`/api/admin/users/${id}/status`).send({ status: 'suspended' });

test('admin routes need a login', async () => {
  expect((await request(createApp()).get('/api/admin/users')).status).toBe(401);
});

test('a customer is refused', async () => {
  const agent = await fullLogin();
  expect((await agent.get('/api/admin/users')).status).toBe(403);
  expect((await suspend(agent)).status).toBe(403);
});

test('a support admin can list users but not suspend them', async () => {
  const agent = await fullLogin('support_admin');
  expect((await agent.get('/api/admin/users')).status).toBe(200);
  expect((await suspend(agent)).status).toBe(403);
});

test('the list never asks for secrets', async () => {
  const agent = await fullLogin('super_admin');
  await agent.get('/api/admin/users');
  expect(User.find).toHaveBeenCalledWith({}, 'email role status mfaEnabled createdAt plan planExpiresAt');
});

test('a super admin can suspend another user, but not themselves', async () => {
  const agent = await fullLogin('super_admin');
  expect((await suspend(agent)).status).toBe(200);
  expect(User.findOneAndUpdate).toHaveBeenLastCalledWith({ _id: otherId }, { status: 'suspended' });
  expect(AuditLog.create).toHaveBeenCalledWith({
    actorEmail: login.email,
    action: 'suspended',
    targetEmail: 'other@example.com',
  });
  expect((await suspend(agent, 'user1')).status).toBe(400);
});

test('suspension ends an open session', async () => {
  const agent = await fullLogin();
  user.status = 'suspended';
  expect((await agent.get('/api/budget')).status).toBe(401);
  expect((await agent.get('/api/auth/me')).body.status).toBe('anonymous');
});

test('a suspended user cannot log in', async () => {
  user.status = 'suspended';
  const res = await request(createApp()).post('/api/auth/login').send(login);
  expect(res.status).toBe(403);
});

test('returns counts with the user list', async () => {
  const agent = await fullLogin('super_admin');
  const res = await agent.get('/api/admin/users');
  expect(res.body.counts).toEqual({ total: 5, suspended: 1, active: 4 });
});

test('a customer cannot read the audit log', async () => {
  const agent = await fullLogin();
  expect((await agent.get('/api/admin/audit')).status).toBe(403);
});

test('account returns the email, role and plan usage', async () => {
  const agent = await fullLogin();
  expect((await agent.get('/api/account')).body).toEqual({
    email: login.email,
    role: 'customer',
    plan: 'Free',
    planExpiresAt: null,
    used: 0,
    limit: 50,
  });
});
