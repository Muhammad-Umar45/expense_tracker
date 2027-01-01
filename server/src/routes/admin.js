const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const requireAuth = require('../middleware/requireAuth');
const requireRole = require('../middleware/requireRole');
const Plan = require('../models/Plan');
const { getPlans } = require('../utils/plans');

// Only these fields leave the server. Never passwords, MFA secrets or expenses.
const SAFE_FIELDS = 'email role status mfaEnabled createdAt plan planExpiresAt';

function createAdminRouter() {
  const router = express.Router();
  router.use(requireAuth, requireRole('super_admin', 'support_admin'));

  // The newest 200 accounts, plus totals for all accounts
  router.get('/users', async (req, res) => {
    const [users, total, suspended] = await Promise.all([
      User.find({}, SAFE_FIELDS).sort({ createdAt: -1 }).limit(200),
      User.countDocuments(),
      User.countDocuments({ status: 'suspended' }),
    ]);
    res.json({ users, counts: { total, suspended, active: total - suspended } });
  });

  // Support admins can look, but only a super admin can suspend or activate
  router.patch('/users/:id/status', requireRole('super_admin'), async (req, res) => {
    const { id } = req.params;
    const status = req.body?.status;
    if (!['active', 'suspended'].includes(status)) {
      return res.status(400).json({ error: 'Status must be active or suspended' });
    }
    if (id === String(req.user._id)) {
      return res.status(400).json({ error: 'You cannot change your own status' });
    }

    const target = mongoose.isValidObjectId(id)
      ? await User.findOneAndUpdate({ _id: id }, { status }).select('email')
      : null;
    if (!target) return res.status(404).json({ error: 'User not found' });

    await AuditLog.create({
      actorEmail: req.user.email,
      action: status === 'suspended' ? 'suspended' : 'activated',
      targetEmail: target.email,
    });
    res.json({ status });
  });

  // Until online payment exists, a super admin gives or removes Pro by hand
  router.patch('/users/:id/plan', requireRole('super_admin'), async (req, res) => {
    const { id } = req.params;
    const { plan, months } = req.body || {};
    if (!['free', 'pro'].includes(plan) || (plan === 'pro' && ![1, 12].includes(months))) {
      return res.status(400).json({ error: 'Choose Free, or Pro for 1 or 12 months' });
    }

    const user = mongoose.isValidObjectId(id)
      ? await User.findById(id).select('email plan planExpiresAt')
      : null;
    if (!user) return res.status(404).json({ error: 'User not found' });

    let planExpiresAt = null;
    if (plan === 'pro') {
      // Renewing early adds to the time already left
      const now = new Date();
      planExpiresAt = new Date(user.plan === 'pro' && user.planExpiresAt > now ? user.planExpiresAt : now);
      planExpiresAt.setUTCMonth(planExpiresAt.getUTCMonth() + months);
    }
    await User.updateOne({ _id: id }, { plan, planExpiresAt });
    await AuditLog.create({
      actorEmail: req.user.email,
      action: plan === 'pro' ? 'gave Pro to' : 'removed Pro from',
      targetEmail: user.email,
    });
    res.json({ plan, planExpiresAt });
  });

  router.put('/plans/:key', requireRole('super_admin'), async (req, res) => {
    const { key } = req.params;
    const current = (await getPlans()).find((item) => item.key === key);
    if (!current) return res.status(404).json({ error: 'Plan not found' });

    const { price, expenseLimit } = req.body || {};
    if (typeof price !== 'string' || !/^\d{1,7}(\.\d{1,2})?$/.test(price)) {
      return res.status(400).json({ error: 'Enter a price of 0 or more' });
    }
    if (typeof expenseLimit !== 'string' || !/^\d{1,6}$/.test(expenseLimit)) {
      return res.status(400).json({ error: 'Enter a whole number limit, or 0 for no limit' });
    }

    const values = {
      price: key === 'free' ? 0 : Math.round(Number(price) * 100),
      expenseLimit: Number(expenseLimit),
    };
    await Plan.updateOne({ key }, values, { upsert: true, runValidators: true });
    await AuditLog.create({
      actorEmail: req.user.email,
      action: 'changed the settings of',
      targetEmail: `the ${current.name} plan`,
    });
    res.json(values);
  });

  router.get('/audit', async (req, res) => {
    const entries = await AuditLog.find().sort({ createdAt: -1 }).limit(100);
    res.json({ entries });
  });

  return router;
}

module.exports = createAdminRouter;
