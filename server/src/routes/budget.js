const express = require('express');
const User = require('../models/User');
const requireAuth = require('../middleware/requireAuth');

function createBudgetRouter() {
  const router = express.Router();
  router.use(requireAuth);

  router.get('/', async (req, res) => {
    const user = await User.findById(req.session.userId).select('monthlyBudget');
    res.json({ budget: user?.monthlyBudget || 0 });
  });

  // Saved in paisa. An empty value removes the budget.
  router.put('/', async (req, res) => {
    const amount = req.body?.amount;
    const valid = typeof amount === 'string' && /^\d{1,9}(\.\d{1,2})?$/.test(amount);
    const budget = amount === '' ? 0 : valid ? Math.round(Number(amount) * 100) : null;
    if (budget === null || (amount !== '' && budget === 0)) {
      return res.status(400).json({ error: 'Enter a budget above 0' });
    }
    await User.updateOne({ _id: req.session.userId }, { monthlyBudget: budget });
    res.json({ budget });
  });

  return router;
}

module.exports = createBudgetRouter;
