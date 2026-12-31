const express = require('express');
const bcrypt = require('bcryptjs');
const { rateLimit } = require('express-rate-limit');
const User = require('../models/User');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Used when the email is unknown, so both failures take about the same time
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);

function readCredentials(body = {}) {
  const { email, password } = body;
  // Rejects objects such as { "$ne": null }, which could change a database query
  if (typeof email !== 'string' || typeof password !== 'string') return null;
  return { email: email.trim().toLowerCase(), password };
}

function sessionStatus(req) {
  if (req.session.userId) return 'authenticated';
  if (!req.session.pendingUserId) return 'anonymous';
  return req.session.needsMfaSetup ? 'mfa_setup_required' : 'mfa_required';
}

// The password was correct, but the user is not logged in until the MFA code is checked
function startPendingSession(req, user) {
  return new Promise((resolve, reject) => {
    // A new session ID prevents session fixation
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.pendingUserId = String(user._id);
      req.session.needsMfaSetup = !user.mfaEnabled;
      // Only 5 minutes to enter the code
      req.session.cookie.maxAge = 5 * 60 * 1000;
      resolve(sessionStatus(req));
    });
  });
}

function createAuthRouter() {
  const router = express.Router();
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    message: { error: 'Too many attempts. Try again later.' },
  });

  router.post('/register', limiter, async (req, res) => {
    const input = readCredentials(req.body);
    if (!input || !EMAIL_PATTERN.test(input.email)) {
      return res.status(400).json({ error: 'Enter a valid email address' });
    }
    // bcrypt only reads the first 72 bytes of a password
    if (input.password.length < 8 || Buffer.byteLength(input.password) > 72) {
      return res.status(400).json({ error: 'Password must be 8 to 72 characters' });
    }

    try {
      const passwordHash = await bcrypt.hash(input.password, 12);
      const user = await User.create({ email: input.email, passwordHash });
      const status = await startPendingSession(req, user);
      res.status(201).json({ status });
    } catch (err) {
      // 11000 is MongoDB's duplicate key error
      if (err.code === 11000) {
        return res.status(409).json({ error: 'That email is already registered' });
      }
      throw err;
    }
  });

  router.post('/login', limiter, async (req, res) => {
    const input = readCredentials(req.body);
    if (!input) return res.status(400).json({ error: 'Email and password are required' });

    const user = await User.findOne({ email: input.email }).select('+passwordHash');
    const matches = await bcrypt.compare(input.password, user ? user.passwordHash : DUMMY_HASH);
    if (!user || !matches) {
      return res.status(401).json({ error: 'Wrong email or password' });
    }

    // Checked only after the password, so strangers cannot learn which accounts are suspended
    if (user.status === 'suspended') {
      return res.status(403).json({ error: 'This account is suspended. Contact support.' });
    }

    const status = await startPendingSession(req, user);
    res.json({ status });
  });

  router.get('/me', (req, res) => {
    res.json({ status: sessionStatus(req) });
  });

  router.post('/logout', (req, res, next) => {
    req.session.destroy((err) => {
      if (err) return next(err);
      res.clearCookie('sid');
      res.json({ status: 'anonymous' });
    });
  });

  return router;
}

module.exports = createAuthRouter;
