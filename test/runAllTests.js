/**
 * TechMart — Master Automated Test Runner
 * Executes all syllabus test suites against isolated fixtures.
 * Zero data loss guarantee: Never touches backend/data/users.json or products.json.
 */

const { setupTestFixtures, teardownTestFixtures, seedTestDatabase, cleanTestDatabase, TEST_PORT } = require('./helpers');

// Initialize isolated test environment variables and fixtures before requiring server
setupTestFixtures();

const { server } = require('../backend/server');

const runAuthTests = require('./auth.test');
const runRBACTests = require('./rbac.test');
const runProductTests = require('./products.test');
const runUploadTests = require('./upload.test');
const runStaticAndCoreTests = require('./staticAndCore.test');
const runWishlistTests = require('./wishlist.test');
const runOrderTests = require('./orders.test');
const runPaymentTests = require('./payments.test');
const runWarehouseTests = require('./warehouses.test');
const runDeliveryTests = require('./delivery.test');
const runIntegrationUpgradeTests = require('./integrationUpgrade.test');
const runAdminCrudTests = require('./adminCrud.test');
const runPhase1SecurityTests = require('./phase1Security.test');
const runPhase2PaymentTests = require('./phase2Payments.test');
const runPhase3DeliveryTests = require('./phase3Delivery.test');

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

  // Connect to isolated test database techmart_test and seed test fixtures
  const { connectDB, disconnectDB } = require('../backend/config/database');
  await connectDB();
  await seedTestDatabase();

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

    // 6. Wishlist & Cross-User Security tests
    await runWishlistTests(assert);

    // 7. Orders & Secure Checkout Workflow tests
    await runOrderTests(assert);

    // 8. Razorpay Payment Gateway tests
    await runPaymentTests(assert);

    // 9. Multi-Warehouse & Inventory Reservation tests
    await runWarehouseTests(assert, { adminCookie, customerCookie });

    // 10. Google Maps Delivery Estimation & Route Selection tests
    await runDeliveryTests(assert, { adminCookie, customerCookie });

    // 11. End-to-End Upgrade Integration & Admin Orders tests
    await runIntegrationUpgradeTests(assert, { adminCookie, customerCookie });

    // 12. Admin Product CRUD, Warehouse CRUD, Overview & Customers tests
    await runAdminCrudTests(assert, { adminCookie, customerCookie });

    // 13. Phase 1 Security & Data Integrity Verification tests
    await runPhase1SecurityTests(assert, { adminCookie, customerCookie });

    // 14. Phase 2 Checkout, Payment, Webhook & Refund Completion tests
    await runPhase2PaymentTests(assert, { adminCookie, customerCookie });

    // 15. Phase 3 Free Haversine Warehouse Selection & Delivery Estimation tests
    await runPhase3DeliveryTests(assert, { adminCookie, customerCookie });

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
    try {
      await cleanTestDatabase();
      await disconnectDB();
    } catch {}
    server.close(() => {
      process.exit(totalFailed > 0 ? 1 : 0);
    });
  }
}

// Allow brief moment for initialization
setTimeout(main, 300);
