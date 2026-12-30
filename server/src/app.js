const path = require('path');
const express = require('express');
const mongoose = require('mongoose');

const app = express();
app.use(express.json());

// Used to check that the server is running and whether the database is connected
app.get('/api/health', (req, res) => {
  const database = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  res.json({ status: 'ok', database });
});

// Unknown API routes return JSON, not the React page
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// Serve the built React app
const dist = path.join(__dirname, '..', '..', 'client', 'dist');
app.use(express.static(dist));
app.get('/{*splat}', (req, res) => res.sendFile(path.join(dist, 'index.html')));

module.exports = app;
