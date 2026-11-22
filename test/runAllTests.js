/**
 * TechMart — Master Automated Test Runner
 * Executes all syllabus test suites against isolated fixtures.
 * Zero data loss guarantee: Never touches backend/data/users.json or products.json.
 */

const { setupTestFixtures, teardownTestFixtures, TEST_PORT } = require('./helpers');

// Initialize isolated test environment variables and fixtures before requiring server
setupTestFixtures();

const { server } = require('../backend/server');

const runAuthTests = require('./auth.test');
const runRBACTests = require('./rbac.test');
const runProductTests = require('./products.test');
const runUploadTests = require('./upload.test');
const runStaticAndCoreTests = require('./staticAndCore.test');

async function main() {
  console.log('\n======================================================');
  console.log('  TechMart Comprehensive Syllabus Test Runner');
  console.log(`  Isolated Test Port: ${TEST_PORT}`);
  console.log('  Fixture Isolation: ACTIVE (users.test.json, products.test.json)');
  console.log('======================================================');

  let totalPassed = 0;
  let totalFailed = 0;

  function assert(condition, testName) {
    if (condition) {
      console.log(`  [PASS] ${testName}`);
      totalPassed++;
    } else {
      console.error(`  [FAIL] ${testName}`);
      totalFailed++;
    }
  }

  // Ensure server is listening on TEST_PORT
  if (!server.listening) {
    await new Promise((resolve) => server.listen(TEST_PORT, '0.0.0.0', resolve));
  }

  try {
    // 1. Authentication & JWT tests
    await runAuthTests(assert);

    // 2. Role-Based Authorization tests
    const { adminCookie, customerCookie } = await runRBACTests(assert);

    // 3. Products REST API & CRUD tests
    await runProductTests(assert, { adminCookie, customerCookie });

    // 4. Multer Upload tests
    await runUploadTests(assert, { adminCookie, customerCookie });

    // 5. Static, 404, Error & Core Modules tests
    await runStaticAndCoreTests(assert);

    console.log('\n======================================================');
    console.log('  FINAL TEST SUMMARY');
    console.log(`  Total Passed: ${totalPassed}`);
    console.log(`  Total Failed: ${totalFailed}`);
    console.log(`  Success Rate: ${((totalPassed / (totalPassed + totalFailed)) * 100).toFixed(1)}%`);
    console.log('======================================================\n');

  } catch (err) {
    console.error('\n[FATAL TEST RUNNER ERROR]', err);
    totalFailed++;
  } finally {
    // Clean up fixtures and close server
    teardownTestFixtures();
    server.close(() => {
      process.exit(totalFailed > 0 ? 1 : 0);
    });
  }
}

// Allow brief moment for initialization
setTimeout(main, 300);
