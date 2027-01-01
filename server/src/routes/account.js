const express = require('express');
const requireAuth = require('../middleware/requireAuth');

// Tells the React app who is logged in, so it can show the right links
function createAccountRouter() {
  const router = express.Router();
  router.get('/', requireAuth, (req, res) => {
    res.json({ email: req.user.email, role: req.user.role });
  });
  return router;
}

module.exports = createAccountRouter;
