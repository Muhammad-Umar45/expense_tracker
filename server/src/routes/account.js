const express = require('express');
const requireAuth = require('../middleware/requireAuth');
const { getUsage } = require('../utils/plans');

// Tells the React app who is logged in, and how much of their plan is used
function createAccountRouter() {
  const router = express.Router();
  router.get('/', requireAuth, async (req, res) => {
    const { plan, used } = await getUsage(req.user);
    res.json({
      email: req.user.email,
      role: req.user.role,
      plan: plan.name,
      planExpiresAt: plan.key === 'pro' ? req.user.planExpiresAt : null,
      used,
      limit: plan.expenseLimit,
    });
  });
  return router;
}

module.exports = createAccountRouter;
