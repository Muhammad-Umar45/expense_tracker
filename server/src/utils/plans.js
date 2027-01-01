const Plan = require('../models/Plan');
const Expense = require('../models/Expense');

const DEFAULTS = {
  free: { key: 'free', name: 'Free', price: 0, expenseLimit: 50 },
  pro: { key: 'pro', name: 'Pro', price: 50000, expenseLimit: 0 },
};

async function getPlans() {
  const saved = await Plan.find();
  return Object.values(DEFAULTS).map((plan) => {
    const edited = saved.find((item) => item.key === plan.key);
    return edited ? { ...plan, price: edited.price, expenseLimit: edited.expenseLimit } : plan;
  });
}

// Pro only counts until its end date. After that the account is on Free again.
const planOf = (user) =>
  user.plan === 'pro' && user.planExpiresAt && user.planExpiresAt > new Date() ? 'pro' : 'free';

// The user's plan, and how much of it has been used this calendar month (UTC)
async function getUsage(user) {
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const [plans, used] = await Promise.all([
    getPlans(),
    Expense.countDocuments({ userId: user._id, createdAt: { $gte: monthStart } }),
  ]);
  const plan = plans.find((item) => item.key === planOf(user));
  return { plan, used, full: plan.expenseLimit > 0 && used >= plan.expenseLimit };
}

module.exports = { getPlans, getUsage, planOf };
