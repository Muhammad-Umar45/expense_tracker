const mongoose = require('mongoose');
const { MongoStore } = require('connect-mongo');
const createApp = require('./app');
const connectDB = require('./config/db');
const { encrypt } = require('./utils/encrypt');

const checkEncryptionKey = () => encrypt('check');

// Azure sets PORT; 3000 is for local use
const port = process.env.PORT || 3000;

async function start() {
  // Stop at once with a clear message if the key is missing
  checkEncryptionKey();
  await connectDB(process.env.MONGODB_URI);

  // Keep sessions in MongoDB so they survive a restart
  const sessionStore =
    mongoose.connection.readyState === 1
      ? MongoStore.create({ client: mongoose.connection.getClient() })
      : undefined;

  createApp({ sessionStore }).listen(port, () => console.log(`Server running on port ${port}`));
}

start();
