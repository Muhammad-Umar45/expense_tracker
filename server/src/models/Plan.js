const mongoose = require('mongoose');

// Only plans a super admin has edited are stored. The others use the defaults in utils/plans.js.
const planSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true, enum: ['free', 'pro'] },
  price: { type: Number, required: true, min: 0 }, // paisa per month
  expenseLimit: { type: Number, required: true, min: 0 }, // new expenses per month, 0 means no limit
});

module.exports = mongoose.model('Plan', planSchema);
