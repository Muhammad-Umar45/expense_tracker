const express = require('express');
const QRCode = require('qrcode');
const OTPAuth = require('otpauth');
const { rateLimit } = require('express-rate-limit');
const User = require('../models/User');
const { encrypt, decrypt } = require('../utils/encrypt');

const PERIOD = 30; // seconds that each code belongs to

function buildTotp(email, secret) {
  return new OTPAuth.TOTP({
    issuer: 'Expense Tracker',
    label: email,
    secret: OTPAuth.Secret.fromBase32(secret),
    digits: 6,
    period: PERIOD,
  });
}

// Only for users who have already passed the password step
function requirePasswordStep(req, res, next) {
  if (!req.session.pendingUserId) {
    return res.status(401).json({ error: 'Log in with your password first' });
  }
  next();
}

function createMfaRouter() {
  const router = express.Router();
  router.use(requirePasswordStep);

  // Counted per account, so changing IP address does not give more guesses
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    keyGenerator: (req) => req.session.pendingUserId,
    skipSuccessfulRequests: true,
    message: { error: 'Too many wrong codes. Try again later.' },
  });

  router.post('/setup', async (req, res) => {
    const user = await User.findById(req.session.pendingUserId).select('+mfaSecret');
    if (!user) return res.status(401).json({ error: 'Log in with your password first' });
    // Otherwise a stolen password would be enough to replace the authenticator
    if (user.mfaEnabled) return res.status(409).json({ error: 'MFA is already set up' });

    let secret;
    if (user.mfaSecret) {
      secret = decrypt(user.mfaSecret);
    } else {
      secret = new OTPAuth.Secret({ size: 20 }).base32;
      await User.updateOne({ _id: user._id }, { mfaSecret: encrypt(secret) });
    }

    const qrCode = await QRCode.toDataURL(buildTotp(user.email, secret).toString());
    res.json({ qrCode, secret });
  });

  router.post('/verify', limiter, async (req, res) => {
    const code = req.body?.code;
    if (typeof code !== 'string' || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ error: 'Enter the 6-digit code' });
    }

    const user = await User.findById(req.session.pendingUserId).select('+mfaSecret');
    if (!user?.mfaSecret) return res.status(400).json({ error: 'Set up MFA first' });
    if (user.status === 'suspended') {
      return res.status(403).json({ error: 'This account is suspended. Contact support.' });
    }

    // window 1 allows one period early or late, for clocks that differ a little
    const delta = buildTotp(user.email, decrypt(user.mfaSecret)).validate({ token: code, window: 1 });
    if (delta === null) return res.status(401).json({ error: 'Wrong code' });

    // Save which time period was used, so the same code cannot be used twice
    const step = Math.floor(Date.now() / 1000 / PERIOD) + delta;
    const result = await User.updateOne(
      { _id: user._id, $or: [{ mfaLastStep: null }, { mfaLastStep: { $lt: step } }] },
      { mfaLastStep: step, mfaEnabled: true }
    );
    if (result.modifiedCount !== 1) {
      return res.status(401).json({ error: 'Code already used. Wait for the next one.' });
    }

    // Both steps passed: start a new, fully logged-in session
    await new Promise((resolve, reject) => {
      req.session.regenerate((err) => (err ? reject(err) : resolve()));
    });
    req.session.userId = String(user._id);
    res.json({ status: 'authenticated' });
  });

  return router;
}

module.exports = createMfaRouter;
