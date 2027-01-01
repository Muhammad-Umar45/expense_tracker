const path = require('path');
const express = require('express');
const session = require('express-session');
const mongoose = require('mongoose');
const createAuthRouter = require('./routes/auth');
const createMfaRouter = require('./routes/mfa');
const createExpenseRouter = require('./routes/expenses');
const createBudgetRouter = require('./routes/budget');
const createAdminRouter = require('./routes/admin');
const createPlanRouter = require('./routes/plans');
const createAccountRouter = require('./routes/account');

function createApp({ sessionStore } = {}) {
  const isProduction = process.env.NODE_ENV === 'production';
  if (isProduction && !process.env.SESSION_SECRET) {
    throw new Error('SESSION_SECRET must be set in production');
  }

  const app = express();
  // Azure ends HTTPS in front of the app, so trust its forwarded headers
  if (isProduction) app.set('trust proxy', 1);
  app.use(express.json());

  // Used to check that the server is running and whether the database is connected
  app.get('/api/health', (req, res) => {
    const database = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
    res.json({ status: 'ok', database });
  });

  app.use(
    '/api',
    session({
      name: 'sid',
      secret: process.env.SESSION_SECRET || 'local-development-only',
      store: sessionStore, // falls back to memory when not given
      resave: false,
      saveUninitialized: false,
      cookie: { httpOnly: true, sameSite: 'lax', secure: isProduction, maxAge: 30 * 60 * 1000 },
    })
  );
  // Changing the session sends the cookie again, so the 30 minutes count from the last request.
  // The 5 minute code step has no userId yet, so it is never extended.
  app.use('/api', (req, res, next) => {
    if (req.session.userId) req.session.lastSeen = Date.now();
    next();
  });

  app.use('/api/auth', createAuthRouter());
  app.use('/api/mfa', createMfaRouter());
  app.use('/api/expenses', createExpenseRouter());
  app.use('/api/budget', createBudgetRouter());
  app.use('/api/admin', createAdminRouter());
  app.use('/api/plans', createPlanRouter());
  app.use('/api/account', createAccountRouter());

  // Unknown API routes return JSON, not the React page
  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

  // Serve the built React app
  const dist = path.join(__dirname, '..', '..', 'client', 'dist');
  app.use(express.static(dist));
  app.get('/{*splat}', (req, res) => res.sendFile(path.join(dist, 'index.html')));

  // Log the details on the server, but do not send them to the browser
  app.use((err, req, res, next) => {
    const status = err.status || 500;
    if (status >= 500) console.error(err);
    res.status(status).json({ error: status >= 500 ? 'Something went wrong' : 'Bad request' });
  });

  return app;
}

module.exports = createApp;
