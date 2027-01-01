const User = require('../models/User');

// userId is set only after both the password and the MFA code are correct.
// The account is read on every request, so suspension takes effect immediately.
async function requireAuth(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Please log in' });
  }
  const user = await User.findById(req.session.userId).select('email role status plan planExpiresAt');
  if (!user || user.status === 'suspended') {
    return req.session.destroy(() => res.status(401).json({ error: 'Please log in' }));
  }
  req.user = user;
  next();
}

module.exports = requireAuth;
