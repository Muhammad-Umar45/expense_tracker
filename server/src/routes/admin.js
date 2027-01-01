const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const requireAuth = require('../middleware/requireAuth');
const requireRole = require('../middleware/requireRole');

// Only these fields leave the server. Never passwords, MFA secrets or expenses.
const SAFE_FIELDS = 'email role status mfaEnabled createdAt';

function createAdminRouter() {
  const router = express.Router();
  router.use(requireAuth, requireRole('super_admin', 'support_admin'));

  router.get('/users', async (req, res) => {
    const users = await User.find({}, SAFE_FIELDS).sort({ createdAt: -1 }).limit(200);
    res.json({ users });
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

    const result = mongoose.isValidObjectId(id)
      ? await User.updateOne({ _id: id }, { status })
      : { matchedCount: 0 };
    if (result.matchedCount !== 1) return res.status(404).json({ error: 'User not found' });
    res.json({ status });
  });

  return router;
}

module.exports = createAdminRouter;
