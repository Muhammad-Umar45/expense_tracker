const express = require('express');
const mongoose = require('mongoose');
const Expense = require('../models/Expense');
const requireAuth = require('../middleware/requireAuth');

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

  router.post('/', async (req, res) => {
    const { amount, category, date, note = '' } = req.body || {};
    const paisa = toPaisa(amount);
    const day = toDate(date);
    const categories = Expense.schema.path('category').enumValues;

    if (!paisa) return res.status(400).json({ error: 'Enter an amount above 0' });
    if (!categories.includes(category)) return res.status(400).json({ error: 'Choose a category' });
    if (!day) return res.status(400).json({ error: 'Choose a date' });
    if (typeof note !== 'string' || note.length > 200) {
      return res.status(400).json({ error: 'Note must be 200 characters or fewer' });
    }

    // The owner comes from the session, never from the request body
    const expense = await Expense.create({
      userId: req.session.userId,
      amount: paisa,
      category,
      date: day,
      note,
    });
    res.status(201).json({ expense });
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
