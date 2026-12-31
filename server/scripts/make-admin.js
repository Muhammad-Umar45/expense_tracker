// Gives an existing account an admin role. There is deliberately no web page for this.
// Usage, from the server folder:
//   node --env-file=.env scripts/make-admin.js you@example.com super_admin
const mongoose = require('mongoose');
const User = require('../src/models/User');

const ROLES = ['customer', 'support_admin', 'super_admin'];

async function main() {
  const [email, role = 'super_admin'] = process.argv.slice(2);
  if (!email || !ROLES.includes(role)) {
    throw new Error(`Usage: make-admin.js <email> [${ROLES.join('|')}]`);
  }
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set');

  await mongoose.connect(process.env.MONGODB_URI);
  const filter = { email: email.toLowerCase() };
  // An account must finish MFA setup before it can become an admin
  if (role !== 'customer') filter.mfaEnabled = true;

  const result = await User.updateOne(filter, { role });
  if (result.matchedCount !== 1) {
    throw new Error('No matching account. Sign up and finish MFA setup first.');
  }
  console.log(`${email} is now ${role}`);
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
