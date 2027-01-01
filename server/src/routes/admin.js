const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const requireAuth = require('../middleware/requireAuth');
const requireRole = require('../middleware/requireRole');

// Only these fields leave the server. Never passwords, MFA secrets or expenses.
const SAFE_FIELDS = 'email role status mfaEnabled createdAt';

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

  router.get('/audit', async (req, res) => {
    const entries = await AuditLog.find().sort({ createdAt: -1 }).limit(100);
    res.json({ entries });
  });

  return router;
}

module.exports = createAdminRouter;
