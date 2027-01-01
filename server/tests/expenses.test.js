const request = require('supertest');
const bcrypt = require('bcryptjs');
const OTPAuth = require('otpauth');
const createApp = require('../src/app');
const User = require('../src/models/User');
const Expense = require('../src/models/Expense');
const Plan = require('../src/models/Plan');
const { encrypt } = require('../src/utils/encrypt');

process.env.MFA_ENCRYPTION_KEY = 'a'.repeat(64); // test value only

const login = { email: 'a@example.com', password: 'correct-password' };
const secret = new OTPAuth.Secret({ size: 20 }).base32;
const valid = { amount: '250.50', category: 'food', date: '2026-12-30', note: 'Lunch' };

// Database calls are faked, so these tests run without MongoDB
beforeEach(() => {
  const user = {
    _id: 'user1',
    email: login.email,
    passwordHash: bcrypt.hashSync(login.password, 4),
    mfaSecret: encrypt(secret),
    mfaEnabled: true,
  };
  const query = () => ({ select: () => Promise.resolve(user) });
  jest.spyOn(User, 'findOne').mockImplementation(query);
  jest.spyOn(User, 'findById').mockImplementation(query);
  jest.spyOn(User, 'updateOne').mockResolvedValue({ modifiedCount: 1 });
  jest.spyOn(Plan, 'find').mockResolvedValue([]);
  jest.spyOn(Expense, 'countDocuments').mockResolvedValue(0);
});
afterEach(() => jest.restoreAllMocks());

async function fullLogin() {
  const agent = request.agent(createApp());
  await agent.post('/api/auth/login').send(login);
  const code = new OTPAuth.TOTP({ secret: OTPAuth.Secret.fromBase32(secret) }).generate();
  await agent.post('/api/mfa/verify').send({ code });
  return agent;
}

test('expenses need a login', async () => {
  const res = await request(createApp()).get('/api/expenses?month=2026-12');
  expect(res.status).toBe(401);
});

test('a password without the MFA code gives no access', async () => {
  const agent = request.agent(createApp());
  await agent.post('/api/auth/login').send(login);
  expect((await agent.get('/api/expenses?month=2026-12')).status).toBe(401);
});

test('lists only my expenses for the month, with the total', async () => {
  const find = jest
    .spyOn(Expense, 'find')
    .mockReturnValue({ sort: () => Promise.resolve([{ amount: 25050 }, { amount: 10000 }]) });
  const agent = await fullLogin();
  const res = await agent.get('/api/expenses?month=2026-12');
  expect(res.body.total).toBe(35050);
  expect(find).toHaveBeenCalledWith({
    userId: 'user1',
    date: { $gte: new Date('2026-12-01'), $lt: new Date('2027-01-01') },
  });
});

test('saves the amount in paisa under the logged-in user', async () => {
  const create = jest.spyOn(Expense, 'create').mockResolvedValue({});
  const agent = await fullLogin();
  const res = await agent.post('/api/expenses').send({ ...valid, userId: 'someone-else' });
  expect(res.status).toBe(201);
  expect(create.mock.calls[0][0]).toMatchObject({ userId: 'user1', amount: 25050 });
});

test.each([
  ['negative amount', { amount: '-5' }],
  ['zero amount', { amount: '0' }],
  ['unknown category', { category: 'games' }],
  ['impossible date', { date: '2026-02-31' }],
  ['long note', { note: 'x'.repeat(201) }],
])('rejects %s', async (name, change) => {
  const agent = await fullLogin();
  const res = await agent.post('/api/expenses').send({ ...valid, ...change });
  expect(res.status).toBe(400);
});

test('delete is limited to my own expense', async () => {
  const remove = jest.spyOn(Expense, 'deleteOne').mockResolvedValue({ deletedCount: 0 });
  const agent = await fullLogin();
  const id = '507f1f77bcf86cd799439011';
  const res = await agent.delete(`/api/expenses/${id}`);
  expect(res.status).toBe(404);
  expect(remove).toHaveBeenCalledWith({ _id: id, userId: 'user1' });
});

const id = '507f1f77bcf86cd799439011';

test('edits only my own expense', async () => {
  const update = jest.spyOn(Expense, 'findOneAndUpdate').mockResolvedValue({ _id: id });
  const agent = await fullLogin();
  const res = await agent.put(`/api/expenses/${id}`).send({ ...valid, userId: 'someone-else' });
  expect(res.status).toBe(200);
  expect(update.mock.calls[0][0]).toEqual({ _id: id, userId: 'user1' });
  expect(update.mock.calls[0][1]).not.toHaveProperty('userId');
});

test('editing an expense that is not mine gives 404', async () => {
  jest.spyOn(Expense, 'findOneAndUpdate').mockResolvedValue(null);
  const agent = await fullLogin();
  expect((await agent.put(`/api/expenses/${id}`).send(valid)).status).toBe(404);
});

test('editing rejects a bad amount', async () => {
  const agent = await fullLogin();
  const res = await agent.put(`/api/expenses/${id}`).send({ ...valid, amount: '-1' });
  expect(res.status).toBe(400);
});

test('adds up six months of totals for my expenses only', async () => {
  const find = jest.spyOn(Expense, 'find').mockReturnValue({
    sort: () =>
      Promise.resolve([
        { amount: 100, date: new Date('2026-07-03') },
        { amount: 200, date: new Date('2026-12-01') },
        { amount: 300, date: new Date('2026-12-30') },
      ]),
  });
  const agent = await fullLogin();
  const { body } = await agent.get('/api/expenses/trend?month=2026-12');
  expect(body.months).toHaveLength(6);
  expect(body.months[0]).toEqual({ month: '2026-07', total: 100 });
  expect(body.months[5]).toEqual({ month: '2026-12', total: 500 });
  expect(find.mock.calls[0][0].userId).toBe('user1');
});

test('trend rejects a bad month', async () => {
  const agent = await fullLogin();
  expect((await agent.get('/api/expenses/trend?month=abc')).status).toBe(400);
});
