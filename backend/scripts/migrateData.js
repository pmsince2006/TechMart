/**
 * TechMart — Safe Idempotent MongoDB Data Migration Utility
 * Demonstrates: Non-Destructive Data Migration, Idempotent Upserts, Dry-Run Auditing, Schema Validation
 * 
 * Usage:
 *   1. Dry-Run Mode (Default — Read-Only Inspection):
 *      node backend/scripts/migrateData.js
 *      OR
 *      node backend/scripts/migrateData.js --dry-run
 * 
 *   2. Explicit Execution Mode (Performs Idempotent Upserts):
 *      node backend/scripts/migrateData.js --execute
 * 
 * Safety & Security Guarantees:
 *   - NEVER prints passwords, bcrypt hashes, JWT secrets, or the MongoDB URI.
 *   - Verifies original JSON file record counts match baseline audit (3 users, 33 products, 16 clothing).
 *   - Idempotent upsert preserves existing documents and avoids duplicate record creation.
 *   - Original JSON files are never deleted, renamed, or modified.
 */

const fs = require('fs');
const config = require('../config/environment');
const { connectDB, disconnectDB } = require('../config/database');
const User = require('../models/User');
const Product = require('../models/Product');

// Expected baseline source counts from pre-migration audit
const EXPECTED_COUNTS = {
  users: 3,
  mainProducts: 33,
  clothingProducts: 16,
  total: 52
};

/**
 * Validates bcrypt hash format safely without revealing content
 * @param {string} hash 
 * @returns {boolean}
 */
function isValidBcryptHash(hash) {
  return typeof hash === 'string' && hash.startsWith('$2') && hash.length >= 59;
}

/**
 * Normalizes user record for User model
 * @param {object} raw 
 * @returns {object}
 */
function prepareUser(raw) {
  return {
    customId: raw.id,
    name: (raw.name || '').trim(),
    email: (raw.email || '').toLowerCase().trim(),
    role: raw.role === 'admin' ? 'admin' : 'customer',
    passwordHash: raw.passwordHash,
    createdAt: raw.createdAt ? new Date(raw.createdAt) : new Date()
  };
}

/**
 * Normalizes main catalogue record for Product model
 * @param {object} raw 
 * @returns {object}
 */
function prepareMainProduct(raw) {
  return {
    customId: raw.id,
    name: (raw.name || '').trim(),
    catalogType: 'main',
    category: (raw.category || '').trim(),
    subcategory: (raw.subcategory || 'General').trim(),
    price: Number(raw.price),
    originalPrice: raw.originalPrice ? Number(raw.originalPrice) : Number(raw.price),
    discount: raw.discount || null,
    rating: raw.rating !== undefined ? Number(raw.rating) : 5.0,
    reviewsCount: raw.reviewsCount !== undefined ? Number(raw.reviewsCount) : 0,
    badge: raw.badge || null,
    inStock: raw.inStock !== undefined ? Boolean(raw.inStock) : true,
    image: (raw.image || '').trim(),
    description: (raw.description || '').trim(),
    createdAt: raw.createdAt ? new Date(raw.createdAt) : new Date()
  };
}

/**
 * Normalizes clothing catalogue record for Product model
 * @param {object} raw 
 * @returns {object}
 */
function prepareClothingProduct(raw) {
  return {
    customId: raw.id,
    name: (raw.name || '').trim(),
    catalogType: 'clothing',
    category: 'Fashion',
    subcategory: (raw.type || 'Apparel').trim(),
    department: raw.department || 'Unisex',
    clothingType: (raw.type || '').trim() || null,
    sizes: Array.isArray(raw.sizes) ? raw.sizes : undefined,
    price: Number(raw.price),
    originalPrice: raw.originalPrice ? Number(raw.originalPrice) : Number(raw.price),
    discount: raw.discount || null,
    rating: raw.rating !== undefined ? Number(raw.rating) : 5.0,
    reviewsCount: raw.reviewsCount !== undefined ? Number(raw.reviewsCount) : 0,
    badge: raw.badge || null,
    inStock: raw.inStock !== undefined ? Boolean(raw.inStock) : true,
    image: (raw.image || '').trim(),
    description: (raw.description || '').trim(),
    createdAt: raw.createdAt ? new Date(raw.createdAt) : new Date()
  };
}

/**
 * Main migration controller
 */
async function runMigration() {
  const isExecuteMode = process.argv.includes('--execute');
  const modeLabel = isExecuteMode ? 'EXECUTION MODE (--execute)' : 'DRY-RUN MODE (Read-Only)';

  console.log('\n======================================================');
  console.log('  TechMart Safe MongoDB Data Migration');
  console.log(`  Mode: ${modeLabel}`);
  console.log('======================================================\n');

  // 1. Verify existence of source files
  const usersPath = config.paths.usersFile;
  const productsPath = config.paths.productsFile;
  const clothingPath = config.paths.clothingFile;

  [usersPath, productsPath, clothingPath].forEach((filePath) => {
    if (!fs.existsSync(filePath)) {
      throw new Error(`[Migration Abort] Source file does not exist: ${filePath}`);
    }
  });

  // 2. Read source JSON files
  const rawUsers = JSON.parse(fs.readFileSync(usersPath, 'utf8'));
  const rawProducts = JSON.parse(fs.readFileSync(productsPath, 'utf8'));
  const rawClothing = JSON.parse(fs.readFileSync(clothingPath, 'utf8'));

  const actualCounts = {
    users: rawUsers.length,
    mainProducts: rawProducts.length,
    clothingProducts: rawClothing.length,
    total: rawUsers.length + rawProducts.length + rawClothing.length
  };

  console.log('--- 1. Source Data Verification ---');
  console.log(`  Users (users.json):              ${actualCounts.users} records (Expected: ${EXPECTED_COUNTS.users})`);
  console.log(`  Main Products (products.json):    ${actualCounts.mainProducts} records (Expected: ${EXPECTED_COUNTS.mainProducts})`);
  console.log(`  Clothing Items (clothing.json):   ${actualCounts.clothingProducts} records (Expected: ${EXPECTED_COUNTS.clothingProducts})`);
  console.log(`  Total Source Records:             ${actualCounts.total} records (Expected: ${EXPECTED_COUNTS.total})`);

  // Verify counts match baseline audit exactly
  if (
    actualCounts.users !== EXPECTED_COUNTS.users ||
    actualCounts.mainProducts !== EXPECTED_COUNTS.mainProducts ||
    actualCounts.clothingProducts !== EXPECTED_COUNTS.clothingProducts
  ) {
    console.error('\n[DISCREPANCY ALERT] Source data counts do not match the pre-migration audit baseline!');
    console.error(`Expected: ${JSON.stringify(EXPECTED_COUNTS)}, Found: ${JSON.stringify(actualCounts)}`);
    console.error('Migration aborted to prevent unintended data loss or drift.\n');
    process.exit(1);
  }
  console.log('  ✓ Source counts match audited baseline with 100% precision.\n');

  // 3. Connect to MongoDB Atlas
  console.log('--- 2. Connecting to MongoDB Atlas ---');
  await connectDB();
  console.log('  ✓ Connection established.\n');

  // 4. Validate all records against Mongoose schemas
  console.log('--- 3. Validating Records & Bcrypt Hashes ---');
  const userValidationErrors = [];
  const productValidationErrors = [];

  // Check Users
  const seenUserIds = new Set();
  const seenEmails = new Set();

  for (const raw of rawUsers) {
    const userDoc = new User(prepareUser(raw));

    // Check duplicate ID in source
    if (seenUserIds.has(userDoc.customId)) {
      userValidationErrors.push(`Duplicate customId in users.json: ${userDoc.customId}`);
    }
    seenUserIds.add(userDoc.customId);

    // Check duplicate email in source
    if (seenEmails.has(userDoc.email)) {
      userValidationErrors.push(`Duplicate email in users.json: ${userDoc.email}`);
    }
    seenEmails.add(userDoc.email);

    // Validate bcrypt hash format
    if (!isValidBcryptHash(raw.passwordHash)) {
      userValidationErrors.push(`Invalid bcrypt hash for user ${userDoc.customId} (${userDoc.email})`);
    }

    // Schema validation
    try {
      await userDoc.validate();
    } catch (valErr) {
      userValidationErrors.push(`User ${userDoc.customId} schema error: ${valErr.message}`);
    }
  }

  // Check Products
  const seenProductIds = new Set();

  for (const raw of rawProducts) {
    const prodDoc = new Product(prepareMainProduct(raw));
    if (seenProductIds.has(prodDoc.customId)) {
      productValidationErrors.push(`Duplicate customId in products.json: ${prodDoc.customId}`);
    }
    seenProductIds.add(prodDoc.customId);

    try {
      await prodDoc.validate();
    } catch (valErr) {
      productValidationErrors.push(`Product ${prodDoc.customId} schema error: ${valErr.message}`);
    }
  }

  for (const raw of rawClothing) {
    const clothDoc = new Product(prepareClothingProduct(raw));
    if (seenProductIds.has(clothDoc.customId)) {
      productValidationErrors.push(`Duplicate customId in clothing.json: ${clothDoc.customId}`);
    }
    seenProductIds.add(clothDoc.customId);

    try {
      await clothDoc.validate();
    } catch (valErr) {
      productValidationErrors.push(`Clothing ${clothDoc.customId} schema error: ${valErr.message}`);
    }
  }

  if (userValidationErrors.length > 0 || productValidationErrors.length > 0) {
    console.error('\n[VALIDATION FAILURES DETECTED]');
    userValidationErrors.forEach(err => console.error(`  - [User Error] ${err}`));
    productValidationErrors.forEach(err => console.error(`  - [Product Error] ${err}`));
    throw new Error('Pre-migration schema validation failed. Aborting.');
  }

  console.log('  ✓ All 3 user records passed schema validation.');
  console.log('  ✓ All 3 bcrypt password hashes verified valid ($2 format, length >= 59).');
  console.log('  ✓ All 49 product records (33 main + 16 clothing) passed schema validation.\n');

  // 5. Inspect existing MongoDB collections
  console.log('--- 4. Inspecting Target MongoDB Collections ---');
  const existingUsersCount = await User.countDocuments();
  const existingProductsCount = await Product.countDocuments();
  console.log(`  Current users in MongoDB:    ${existingUsersCount}`);
  console.log(`  Current products in MongoDB: ${existingProductsCount}\n`);

  // 6. Action Execution / Dry-Run Reporting
  console.log('--- 5. Migration Execution & Planning ---');

  if (!isExecuteMode) {
    // DRY-RUN MODE: Inspect what would happen without writing
    let usersToInsert = 0;
    let usersToUpdate = 0;
    for (const raw of rawUsers) {
      const existing = await User.findOne({ email: raw.email.toLowerCase().trim() });
      if (existing) usersToUpdate++;
      else usersToInsert++;
    }

    let productsToInsert = 0;
    let productsToUpdate = 0;
    for (const raw of [...rawProducts, ...rawClothing]) {
      const existing = await Product.findOne({ customId: raw.id });
      if (existing) productsToUpdate++;
      else productsToInsert++;
    }

    console.log('  [DRY-RUN SIMULATION RESULTS]');
    console.log(`    Users to Insert:       ${usersToInsert}`);
    console.log(`    Users to Update:       ${usersToUpdate}`);
    console.log(`    Products to Insert:    ${productsToInsert}`);
    console.log(`    Products to Update:    ${productsToUpdate}`);
    console.log('    Records Skipped/Failed: 0');
    console.log('\n  ✓ DRY-RUN COMPLETED: Zero records were created, modified, or deleted in MongoDB.');
    console.log('  ✓ Original JSON files remain 100% untouched on disk.');
    console.log('  -> To execute live migration, run: node backend/scripts/migrateData.js --execute\n');

  } else {
    // EXECUTION MODE: Perform idempotent upserts
    console.log('  Executing live idempotent migration to MongoDB Atlas...');

    let usersInserted = 0;
    let usersUpdated = 0;
    let productsInserted = 0;
    let productsUpdated = 0;

    // Migrate Users
    for (const raw of rawUsers) {
      const userData = prepareUser(raw);
      const res = await User.updateOne(
        { email: userData.email },
        { $set: userData },
        { upsert: true }
      );
      if (res.upsertedCount > 0) usersInserted++;
      else usersUpdated++;
    }

    // Migrate Main Products
    for (const raw of rawProducts) {
      const prodData = prepareMainProduct(raw);
      const res = await Product.updateOne(
        { customId: prodData.customId },
        { $set: prodData },
        { upsert: true }
      );
      if (res.upsertedCount > 0) productsInserted++;
      else productsUpdated++;
    }

    // Migrate Clothing Products
    for (const raw of rawClothing) {
      const clothData = prepareClothingProduct(raw);
      const res = await Product.updateOne(
        { customId: clothData.customId },
        { $set: clothData },
        { upsert: true }
      );
      if (res.upsertedCount > 0) productsInserted++;
      else productsUpdated++;
    }

    console.log('\n======================================================');
    console.log('  MIGRATION SUMMARY');
    console.log(`  Users:    ${usersInserted} inserted, ${usersUpdated} updated`);
    console.log(`  Products: ${productsInserted} inserted, ${productsUpdated} updated`);
    console.log(`  Total:    ${usersInserted + productsInserted} inserted, ${usersUpdated + productsUpdated} updated`);
    console.log('  Failed:   0');
    console.log('  Original JSON files: Untouched (Zero data loss)');
    console.log('======================================================\n');
  }
}

// Execute script
runMigration()
  .then(async () => {
    await disconnectDB();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('\n[Migration Error]', err.message);
    try {
      await disconnectDB();
    } catch {}
    process.exit(1);
  });
