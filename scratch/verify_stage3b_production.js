const fs = require('fs');
const path = require('path');
const { connectDB, disconnectDB } = require('../backend/config/database');
const User = require('../backend/models/User');
const Product = require('../backend/models/Product');
const env = require('../backend/config/environment');

async function verifyProductionData() {
  console.log(`Connecting to database: ${env.mongodb.dbName}`);
  if (env.mongodb.dbName !== 'techmart') {
    throw new Error(`CRITICAL: Expected dbName 'techmart', but got '${env.mongodb.dbName}'`);
  }

  await connectDB();

  // 1. Total counts
  const userCount = await User.countDocuments();
  const productCount = await Product.countDocuments();
  const mainCount = await Product.countDocuments({ catalogType: 'main' });
  const clothingCount = await Product.countDocuments({ catalogType: 'clothing' });

  console.log('=== RECORD COUNTS IN PRODUCTION (techmart) ===');
  console.log(`Users: ${userCount} (Expected: 3)`);
  console.log(`Products: ${productCount} (Expected: 49)`);
  console.log(`Main Catalog Products: ${mainCount} (Expected: 33)`);
  console.log(`Clothing Catalog Products: ${clothingCount} (Expected: 16)`);

  if (userCount !== 3 || productCount !== 49 || mainCount !== 33 || clothingCount !== 16) {
    throw new Error('Record count mismatch in production techmart database!');
  }

  // 2. Main products field-by-field verification against frontend/data/products.json
  const mainJsonPath = path.join(__dirname, '../frontend/data/products.json');
  const mainJson = JSON.parse(fs.readFileSync(mainJsonPath, 'utf8'));
  console.log(`\n=== VERIFYING 33 MAIN PRODUCTS AGAINST ${path.basename(mainJsonPath)} ===`);

  let allMainPassed = true;
  for (const src of mainJson) {
    const doc = await Product.findOne({ customId: src.id, catalogType: 'main' });
    if (!doc) {
      console.error(`[FAIL] Missing main product: ${src.id} (${src.name})`);
      allMainPassed = false;
      continue;
    }

    const nameMatch = doc.name === src.name;
    const catMatch = doc.category === src.category;
    const subMatch = (doc.subcategory || 'General') === (src.subcategory || 'General');
    const priceMatch = Number(doc.price) === Number(src.price);
    const discMatch = (doc.discount || null) === (src.discount || null);
    const ratingMatch = Number(doc.rating) === (src.rating !== undefined ? Number(src.rating) : 5.0);
    const stockMatch = Boolean(doc.inStock) === (src.inStock !== undefined ? Boolean(src.inStock) : true);
    const imgMatch = doc.image === src.image;
    const descMatch = (doc.description || '') === (src.description || '');

    const pass = nameMatch && catMatch && subMatch && priceMatch && discMatch && ratingMatch && stockMatch && imgMatch && descMatch;
    if (!pass) {
      console.error(`[FAIL] Field mismatch in ${src.id}: name=${nameMatch}, cat=${catMatch}, price=${priceMatch}, stock=${stockMatch}`);
      allMainPassed = false;
    }
  }
  console.log(`All 33 Main Products Field-by-Field Match: ${allMainPassed ? 'PASS' : 'FAIL'}`);

  // 3. Clothing products field-by-field verification against frontend/data/clothing.json
  const clothingJsonPath = path.join(__dirname, '../frontend/data/clothing.json');
  const clothingJson = JSON.parse(fs.readFileSync(clothingJsonPath, 'utf8'));
  console.log(`\n=== VERIFYING 16 CLOTHING PRODUCTS AGAINST ${path.basename(clothingJsonPath)} ===`);

  let allClothingPassed = true;
  for (const src of clothingJson) {
    const doc = await Product.findOne({ customId: src.id, catalogType: 'clothing' });
    if (!doc) {
      console.error(`[FAIL] Missing clothing product: ${src.id} (${src.name})`);
      allClothingPassed = false;
      continue;
    }

    const nameMatch = doc.name === src.name;
    const deptMatch = (doc.department || 'Unisex') === (src.department || 'Unisex');
    const typeMatch = (doc.clothingType || '') === (src.type || '');
    const priceMatch = Number(doc.price) === Number(src.price);
    const discMatch = (doc.discount || null) === (src.discount || null);
    const ratingMatch = Number(doc.rating) === (src.rating !== undefined ? Number(src.rating) : 5.0);
    const sizesMatch = JSON.stringify(doc.sizes || []) === JSON.stringify(src.sizes || []);
    const imgMatch = doc.image === src.image;
    const descMatch = (doc.description || '') === (src.description || '');

    const pass = nameMatch && deptMatch && typeMatch && priceMatch && discMatch && ratingMatch && sizesMatch && imgMatch && descMatch;
    if (!pass) {
      console.error(`[FAIL] Field mismatch in clothing ${src.id}: name=${nameMatch}, dept=${deptMatch}, type=${typeMatch}, price=${priceMatch}`);
      allClothingPassed = false;
    }
  }
  console.log(`All 16 Clothing Products Field-by-Field Match: ${allClothingPassed ? 'PASS' : 'FAIL'}`);

  // 4. Verify 3 Production Users are intact
  const usersJson = JSON.parse(fs.readFileSync(path.join(__dirname, '../backend/data/users.json'), 'utf8'));
  console.log(`\n=== VERIFYING 3 USERS IN PRODUCTION techmart ===`);
  let allUsersPassed = true;
  for (const u of usersJson) {
    const doc = await User.findOne({ customId: u.id }).select('+passwordHash');
    if (!doc) {
      console.error(`[FAIL] User missing: ${u.id}`);
      allUsersPassed = false;
      continue;
    }
    const hashMatch = doc.passwordHash === u.passwordHash;
    if (!hashMatch) {
      console.error(`[FAIL] User hash mismatch: ${u.id}`);
      allUsersPassed = false;
    }
  }
  console.log(`All 3 Users & Hashes Preserved: ${allUsersPassed ? 'PASS' : 'FAIL'}`);

  await disconnectDB();
  console.log('\nProduction verification completed cleanly.');
}

verifyProductionData().catch(err => {
  console.error('[Verification Error]', err);
  process.exit(1);
});
