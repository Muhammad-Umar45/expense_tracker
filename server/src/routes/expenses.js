const express = require('express');
const mongoose = require('mongoose');
const Expense = require('../models/Expense');
const requireAuth = require('../middleware/requireAuth');
const { getUsage } = require('../utils/plans');

// Turns text such as "250.5" into 25050 paisa. Returns null if it is not a valid amount.
function toPaisa(value) {
  if (typeof value !== 'string' || !/^\d{1,9}(\.\d{1,2})?$/.test(value)) return null;
  const paisa = Math.round(Number(value) * 100);
  return paisa > 0 ? paisa : null;
}

// Accepts only real dates written as YYYY-MM-DD
function toDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) ? date : null;
}

// Checks the fields of a new or edited expense
function readExpense(body = {}) {
  const { amount, category, date, note = '' } = body;
  const paisa = toPaisa(amount);
  const day = toDate(date);

  if (!paisa) return { error: 'Enter an amount above 0' };
  if (!Expense.schema.path('category').enumValues.includes(category)) {
    return { error: 'Choose a category' };
  }
  if (!day) return { error: 'Choose a date' };
  if (typeof note !== 'string' || note.length > 200) {
    return { error: 'Note must be 200 characters or fewer' };
  }
  return { values: { amount: paisa, category, date: day, note } };
}

function createExpenseRouter() {
  const router = express.Router();
  router.use(requireAuth);

  // One month of the logged-in user's expenses, with the total
  router.get('/', async (req, res) => {
    const { month } = req.query;
    const start = typeof month === 'string' && /^\d{4}-\d{2}$/.test(month) && toDate(`${month}-01`);
    if (!start) return res.status(400).json({ error: 'Month must look like 2026-12' });
    const end = new Date(start);
    end.setUTCMonth(end.getUTCMonth() + 1);

    const expenses = await Expense.find({
      userId: req.session.userId,
      date: { $gte: start, $lt: end },
    }).sort({ date: -1, createdAt: -1 });

    const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
    res.json({ expenses, total });
  });

  // Totals for the six months ending with the chosen month
  router.get('/trend', async (req, res) => {
    const { month } = req.query;
    const last = typeof month === 'string' && /^\d{4}-\d{2}$/.test(month) && toDate(`${month}-01`);
    if (!last) return res.status(400).json({ error: 'Month must look like 2026-12' });

    const months = [-5, -4, -3, -2, -1, 0].map((offset) => {
      const day = new Date(last);
      day.setUTCMonth(day.getUTCMonth() + offset);
      return { month: day.toISOString().slice(0, 7), total: 0 };
    });
    const end = new Date(last);
    end.setUTCMonth(end.getUTCMonth() + 1);

    const expenses = await Expense.find({
      userId: req.session.userId,
      date: { $gte: new Date(`${months[0].month}-01T00:00:00Z`), $lt: end },
    }).sort({ date: 1 });

    for (const expense of expenses) {
      const entry = months.find((item) => item.month === expense.date.toISOString().slice(0, 7));
      if (entry) entry.total += expense.amount;
    }
    res.json({ months });
  });

  router.post('/', async (req, res) => {
    const { values, error } = readExpense(req.body);
    if (error) return res.status(400).json({ error });

    // The plan limit is checked here, so it cannot be skipped from the browser
    const { plan, full } = await getUsage(req.user);
    if (full) {
      return res.status(403).json({
        error: `Your ${plan.name} plan allows ${plan.expenseLimit} new expenses a month. See Plans to upgrade.`,
      });
    }

    // The owner comes from the session, never from the request body
    const expense = await Expense.create({ userId: req.session.userId, ...values });
    res.status(201).json({ expense });
  });

  router.put('/:id', async (req, res) => {
    const { values, error } = readExpense(req.body);
    if (error) return res.status(400).json({ error });

    // Filtering on userId stops one user changing another user's expense
    const expense = mongoose.isValidObjectId(req.params.id)
      ? await Expense.findOneAndUpdate({ _id: req.params.id, userId: req.session.userId }, values, {
          returnDocument: 'after',
          runValidators: true,
        })
      : null;
    if (!expense) return res.status(404).json({ error: 'Expense not found' });
    res.json({ expense });
  });

  router.delete('/:id', async (req, res) => {
    const { id } = req.params;
    // Filtering on userId stops one user deleting another user's expense
    const result = mongoose.isValidObjectId(id)
      ? await Expense.deleteOne({ _id: id, userId: req.session.userId })
      : { deletedCount: 0 };
    if (result.deletedCount !== 1) return res.status(404).json({ error: 'Expense not found' });
    res.json({ deleted: true });
  });

  return router;
}

module.exports = createExpenseRouter;
