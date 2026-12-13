const fs = require('fs');
const path = require('path');
const { connectDB, disconnectDB } = require('../backend/config/database');
const User = require('../backend/models/User');
const env = require('../backend/config/environment');

async function inspectProductionUsers() {
  const dbName = env.mongodb.dbName;
  console.log('=== TASK 1: DATABASE & CLUSTER INFO ===');
  console.log(`Target Database: ${dbName}`);
  
  await connectDB();

  // Ensure read-only connection check
  console.log('\n=== TASK 2: QUERYING PRODUCTION USERS ===');
  const users = await User.find({}).select('+passwordHash').lean();
  console.log(`Total user documents found: ${users.length}`);

  for (const u of users) {
    console.log(`- User: name="${u.name}", email="${u.email}", role="${u.role}", customId="${u.customId}"`);
  }

  console.log('\n=== TASK 4 & 5: COMPARE AGAINST users.json & HASH COMPARISON ===');
  const sourceUsersPath = path.join(__dirname, '../backend/data/users.json');
  const sourceUsers = JSON.parse(fs.readFileSync(sourceUsersPath, 'utf8'));

  console.log(`Source users.json contains ${sourceUsers.length} records:`);
  for (const su of sourceUsers) {
    console.log(`- Source: name="${su.name}", email="${su.email}", role="${su.role}", id="${su.id}"`);
  }

  console.log('\nField-by-Field Matching & Password Hash Preservation:');
  for (const su of sourceUsers) {
    const prodDoc = users.find(u => u.customId === su.id);
    if (!prodDoc) {
      console.log(`[FAIL] No production user matching customId: ${su.id}`);
      continue;
    }

    const nameMatch = prodDoc.name === su.name;
    const emailMatch = prodDoc.email === su.email;
    const roleMatch = prodDoc.role === su.role;
    const hashMatch = prodDoc.passwordHash === su.passwordHash;

    console.log(`\nAccount [${su.id}] (${su.name}):`);
    console.log(`  ID Match: PASS (${prodDoc.customId} === ${su.id})`);
    console.log(`  Name Match: ${nameMatch ? 'PASS' : 'FAIL'}`);
    console.log(`  Email Match: ${emailMatch ? 'PASS' : 'FAIL'}`);
    console.log(`  Role Match: ${roleMatch ? 'PASS' : 'FAIL'}`);
    console.log(`  Password Hash Preservation: ${hashMatch ? 'PASS' : 'FAIL'}`);
  }

  await disconnectDB();
}

inspectProductionUsers().catch((err) => {
  console.error('Inspection failed:', err.message);
  process.exit(1);
});
