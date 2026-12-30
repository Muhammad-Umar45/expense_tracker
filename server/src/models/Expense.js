const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // Stored in paisa (whole numbers) to avoid rounding errors
    amount: {
      type: Number,
      required: true,
      min: 1,
      validate: { validator: Number.isInteger, message: 'Amount must be a whole number of paisa' },
    },
    category: { type: String, required: true, enum: ['food', 'transport', 'study', 'bills', 'other'] },
    date: { type: Date, required: true, default: Date.now },
    note: { type: String, trim: true, maxlength: 200 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Expense', expenseSchema);
