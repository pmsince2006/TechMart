const assert = require('assert');

// 1. First, require the module BEFORE setting any environment variable
delete process.env.MONGODB_DB_NAME;
const { connectDB, disconnectDB, getConnectionOptions } = require('../backend/config/database');

console.log('--- TEST 1: Default DB selection upon require ---');
const defaultOpts = getConnectionOptions();
console.log('Default dbName:', defaultOpts.dbName);
assert.strictEqual(defaultOpts.dbName, 'techmart', 'Default dbName must be "techmart"');
console.log('PASS: Default configuration selects "techmart"');

console.log('\n--- TEST 2: Dynamic evaluation when env changes AFTER module was imported ---');
process.env.MONGODB_DB_NAME = 'techmart_test';
const testOpts = getConnectionOptions();
console.log('Updated dbName after process.env change:', testOpts.dbName);
assert.strictEqual(testOpts.dbName, 'techmart_test', 'Must dynamically evaluate to "techmart_test"');
console.log('PASS: Changing process.env.MONGODB_DB_NAME is respected even though module was already imported');

console.log('\n--- TEST 3: Custom options override ---');
const customOpts = getConnectionOptions({ dbName: 'custom_override_db' });
console.log('Custom override dbName:', customOpts.dbName);
assert.strictEqual(customOpts.dbName, 'custom_override_db', 'Custom options must override');
console.log('PASS: Custom options override works correctly');

console.log('\n--- TEST 4: Live connection to techmart_test ---');
async function testLiveConnection() {
  process.env.MONGODB_DB_NAME = 'techmart_test';
  const conn = await connectDB();
  console.log('Connected database name:', conn.name);
  assert.strictEqual(conn.name, 'techmart_test', 'Connected database must be techmart_test');
  console.log('PASS: connectDB() connected to techmart_test as requested');
  await disconnectDB();
  console.log('Cleanly disconnected.');
}

testLiveConnection().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
