const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // select: false keeps secrets out of normal queries
    passwordHash: { type: String, required: true, select: false },
    mfaSecret: { type: String, select: false },
    mfaEnabled: { type: Boolean, default: false },
    // Sign-up never sets these two, so nobody can register as an admin
    role: { type: String, enum: ['customer', 'support_admin', 'super_admin'], default: 'customer' },
    status: { type: String, enum: ['active', 'suspended'], default: 'active' },
    plan: { type: String, enum: ['free', 'pro'], default: 'free' },
    planExpiresAt: { type: Date },
    monthlyBudget: { type: Number, default: 0 }, // paisa, 0 means not set
    mfaLastStep: { type: Number }, // stops a code being used twice
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
