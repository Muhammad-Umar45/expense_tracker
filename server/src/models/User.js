const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // select: false keeps secrets out of normal queries
    passwordHash: { type: String, required: true, select: false },
    mfaSecret: { type: String, select: false },
    mfaEnabled: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
