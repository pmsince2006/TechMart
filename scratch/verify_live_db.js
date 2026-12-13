const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const { connectDB, disconnectDB } = require('../backend/config/database');
const User = require('../backend/models/User');
const Product = require('../backend/models/Product');
const env = require('../backend/config/environment');

async function verify() {
  console.log(`Connecting to database: ${env.mongodb.dbName}`);
  if (env.mongodb.dbName !== 'techmart') {
    throw new Error(`Expected dbName 'techmart', but got '${env.mongodb.dbName}'`);
  }

  await connectDB();

  // 1. Check User count
  const userCount = await User.countDocuments();
  console.log(`User count in ${env.mongodb.dbName}: ${userCount} (Expected: 3)`);

  // 2. Check Product count
  const productCount = await Product.countDocuments();
  console.log(`Product count in ${env.mongodb.dbName}: ${productCount} (Expected: 49)`);

  // 3. Compare with source users.json
  const sourceUsers = JSON.parse(fs.readFileSync(path.join(__dirname, '../backend/data/users.json'), 'utf8'));
  console.log(`Source users count in users.json: ${sourceUsers.length}`);

  let allUsersMatched = true;
  let allHashesMatched = true;

  for (const src of sourceUsers) {
    const doc = await User.findOne({ customId: src.id }).select('+passwordHash');
    if (!doc) {
      console.error(`User not found: ${src.id} (${src.email})`);
      allUsersMatched = false;
      continue;
    }
    const nameMatch = doc.name === src.name;
    const emailMatch = doc.email === src.email;
    const roleMatch = doc.role === src.role;
    const hashMatch = doc.passwordHash === src.passwordHash;

    if (!nameMatch || !emailMatch || !roleMatch) {
      console.error(`Mismatch for user ${src.id}: name=${nameMatch}, email=${emailMatch}, role=${roleMatch}`);
      allUsersMatched = false;
    }
    if (!hashMatch) {
      console.error(`Password hash mismatch for user ${src.id}`);
      allHashesMatched = false;
    }
  }

  console.log(`All 3 users found and verified: ${allUsersMatched}`);
  console.log(`All password hashes preserved exactly: ${allHashesMatched}`);

  await disconnectDB();
  console.log('Verification completed cleanly.');
}

verify().catch((err) => {
  console.error('Verification failed:', err.message);
  process.exit(1);
});
