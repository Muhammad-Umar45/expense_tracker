const mongoose = require('mongoose');

async function connectDB(uri) {
  if (!uri) {
    console.warn('MONGODB_URI is not set, so no database is connected');
    return;
  }
  try {
    await mongoose.connect(uri);
    console.log('Database connected');
  } catch (err) {
    console.error('Database connection failed:', err.message);
  }
}

module.exports = connectDB;
