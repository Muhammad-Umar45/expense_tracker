const request = require('supertest');
const bcrypt = require('bcryptjs');
const OTPAuth = require('otpauth');
const createApp = require('../src/app');
const User = require('../src/models/User');
const Expense = require('../src/models/Expense');
const Plan = require('../src/models/Plan');
const AuditLog = require('../src/models/AuditLog');
const { encrypt } = require('../src/utils/encrypt');

process.env.MFA_ENCRYPTION_KEY = 'a'.repeat(64); // test value only

const login = { email: 'a@example.com', password: 'correct-password' };
const secret = new OTPAuth.Secret({ size: 20 }).base32;
const otherId = '507f1f77bcf86cd799439011';
const expense = { amount: '100', category: 'food', date: '2026-12-30' };
const nextYear = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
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
  jest.spyOn(User, 'updateOne').mockResolvedValue({ modifiedCount: 1 });
  jest.spyOn(Plan, 'find').mockResolvedValue([]);
  jest.spyOn(Plan, 'updateOne').mockResolvedValue({});
  jest.spyOn(AuditLog, 'create').mockResolvedValue({});
  jest.spyOn(Expense, 'countDocuments').mockResolvedValue(0);
  jest.spyOn(Expense, 'create').mockResolvedValue({});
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

test('anyone can see the plans', async () => {
  const res = await request(createApp()).get('/api/plans');
  expect(res.body.plans.map((plan) => plan.key)).toEqual(['free', 'pro']);
});

test('a free account stops at the limit', async () => {
  Expense.countDocuments.mockResolvedValue(50);
  const agent = await fullLogin();
  const res = await agent.post('/api/expenses').send(expense);
  expect(res.status).toBe(403);
  expect(Expense.create).not.toHaveBeenCalled();
});

test('a free account below the limit can add', async () => {
  Expense.countDocuments.mockResolvedValue(49);
  const agent = await fullLogin();
  expect((await agent.post('/api/expenses').send(expense)).status).toBe(201);
});

test('Pro has no limit until it ends', async () => {
  Expense.countDocuments.mockResolvedValue(500);
  user.plan = 'pro';
  user.planExpiresAt = nextYear;
  const agent = await fullLogin();
  expect((await agent.post('/api/expenses').send(expense)).status).toBe(201);

  user.planExpiresAt = new Date('2020-01-01');
  expect((await agent.post('/api/expenses').send(expense)).status).toBe(403);
});

test('only a super admin can change plans', async () => {
  for (const role of ['customer', 'support_admin']) {
    const agent = await fullLogin(role);
    const give = await agent.patch(`/api/admin/users/${otherId}/plan`).send({ plan: 'pro', months: 1 });
    const edit = await agent.put('/api/admin/plans/pro').send({ price: '1', expenseLimit: '0' });
    expect([give.status, edit.status]).toEqual([403, 403]);
  }
});

test('a super admin can give Pro, and it is logged', async () => {
  const agent = await fullLogin('super_admin');
  const res = await agent.patch(`/api/admin/users/${otherId}/plan`).send({ plan: 'pro', months: 1 });
  expect(res.status).toBe(200);
  expect(new Date(res.body.planExpiresAt) > new Date()).toBe(true);
  expect(AuditLog.create).toHaveBeenCalledWith(expect.objectContaining({ action: 'gave Pro to' }));
});

test('plan settings are checked and saved in paisa', async () => {
  const agent = await fullLogin('super_admin');
  const bad = await agent.put('/api/admin/plans/pro').send({ price: '-5', expenseLimit: '0' });
  expect(bad.status).toBe(400);
  await agent.put('/api/admin/plans/pro').send({ price: '750', expenseLimit: '0' });
  expect(Plan.updateOne).toHaveBeenCalledWith(
    { key: 'pro' },
    { price: 75000, expenseLimit: 0 },
    { upsert: true, runValidators: true }
  );
});
