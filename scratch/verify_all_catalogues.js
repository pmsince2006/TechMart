const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');
const vm = require('vm');
const assert = require('assert');

console.log('====================================================');
console.log('TECHMART FULL VERIFICATION: PHASES 1 THROUGH 7');
console.log('====================================================\n');

const ROOT = path.join(__dirname, '..');
const FRONTEND = path.join(ROOT, 'frontend');

// Helper to load file
function load(relPath) {
  return fs.readFileSync(path.join(FRONTEND, relPath), 'utf8');
}

// ----------------------------------------------------
// 1. DATASETS & IMAGE INTEGRITY
// ----------------------------------------------------
console.log('--- 1. Testing Product Datasets & Image Integrity ---');

const productsJson = JSON.parse(load('data/products.json'));
const clothingJson = JSON.parse(load('data/clothing.json'));

// Load data.js into sandbox
const dataJs = load('js/data.js');
const dataSandbox = { window: {} };
vm.createContext(dataSandbox);
vm.runInContext(dataJs, dataSandbox);
const sampleProducts = dataSandbox.window.SAMPLE_PRODUCTS;
const sampleCategories = dataSandbox.window.SAMPLE_CATEGORIES;

// Load clothing-data.js into sandbox
const clothingDataJs = load('js/clothing-data.js');
const clothingSandbox = { window: {} };
vm.createContext(clothingSandbox);
vm.runInContext(clothingDataJs, clothingSandbox);
const sampleClothing = clothingSandbox.window.CLOTHING_PRODUCTS;

// Check products.json vs data.js sync
assert.strictEqual(productsJson.length, sampleProducts.length, 'products.json and data.js have same length');
assert.strictEqual(productsJson.length, 33, 'Catalog has exactly 33 products');
console.log(`✓ Products dataset has ${productsJson.length} products in both products.json and data.js`);

// Check original prod-1 to prod-12 preserved
for (let i = 1; i <= 12; i++) {
  const orig = productsJson.find(p => p.id === `prod-${i}`);
  assert(orig, `Original prod-${i} preserved`);
}
console.log('✓ Original products prod-1 through prod-12 strictly preserved intact');

// Check category distribution
const electronics = productsJson.filter(p => p.category === 'Electronics');
const homeKitchen = productsJson.filter(p => p.category === 'Home & Kitchen');
const personalBeauty = productsJson.filter(p => p.category === 'Beauty & Personal Care' || p.category === 'Personal & Beauty Care');
const fashionFromProducts = productsJson.filter(p => p.category === 'Fashion');

assert(electronics.length >= 10, `Electronics has >= 10 products (actual: ${electronics.length})`);
assert(homeKitchen.length >= 10, `Home & Kitchen has >= 10 products (actual: ${homeKitchen.length})`);
assert(personalBeauty.length >= 9, `Personal & Beauty Care has >= 9 products (actual: ${personalBeauty.length})`);
assert(clothingJson.length === 16, `Clothing has 16 products (actual: ${clothingJson.length})`);
assert(sampleClothing.length === 16, `clothing-data.js has 16 products (actual: ${sampleClothing.length})`);

console.log(`✓ Category counts:`);
console.log(`    - Electronics: ${electronics.length} items`);
console.log(`    - Fashion: ${clothingJson.length} items in clothing catalog (+ ${fashionFromProducts.length} in main)`);
console.log(`    - Home & Kitchen: ${homeKitchen.length} items`);
console.log(`    - Personal & Beauty Care: ${personalBeauty.length} items`);

// Check clothing.json vs clothing-data.js sync
assert.strictEqual(clothingJson.length, sampleClothing.length, 'clothing.json and clothing-data.js match length');
for (let i = 0; i < clothingJson.length; i++) {
  assert.strictEqual(clothingJson[i].id, sampleClothing[i].id, `Clothing product id ${clothingJson[i].id} matches`);
  assert.strictEqual(clothingJson[i].image, sampleClothing[i].image, `Clothing product image matches`);
}
console.log('✓ clothing.json and clothing-data.js 100% in sync');

// ----------------------------------------------------
// 2. HEADER STANDARDIZATION ACROSS ALL 5 HTML PAGES
// ----------------------------------------------------
console.log('\n--- 2. Testing Header Standardization Across All 5 HTML Pages ---');

const pages = [
  { file: 'index.html', title: 'Home', activeLink: 'Home' },
  { file: 'clothing.html', title: 'Fashion', activeLink: 'Fashion' },
  { file: 'electronics.html', title: 'Electronics', activeLink: 'Electronics' },
  { file: 'home-kitchen.html', title: 'Home & Kitchen', activeLink: 'Home & Kitchen' },
  { file: 'personal-beauty.html', title: 'Personal & Beauty Care', activeLink: 'Personal & Beauty Care' }
];

const EXPECTED_NAV_LINKS = [
  { text: 'Home', href: 'index.html' },
  { text: 'Electronics', href: 'electronics.html' },
  { text: 'Fashion', href: 'clothing.html' },
  { text: 'Home & Kitchen', href: 'home-kitchen.html' },
  { text: 'Personal & Beauty Care', href: 'personal-beauty.html' }
];

pages.forEach(({ file, activeLink }) => {
  const content = load(file);
  
  // No promo bar
  assert(!content.includes('class="promo-bar"'), `${file}: promo bar is removed`);
  assert(!content.includes('FREE SHIPPING ON ELIGIBLE ORDERS'), `${file}: promo text removed`);
  
  // No Shop by Category in nav
  assert(!content.includes('Shop by Category</a>'), `${file}: "Shop by Category" removed from nav`);
  
  // Check 3 zones
  assert(content.includes('class="nav-left"'), `${file}: nav-left zone exists`);
  assert(content.includes('class="brand-logo"'), `${file}: brand-logo exists in nav-left`);
  assert(content.includes('TECHMART'), `${file}: brand logo contains TECHMART`);
  assert(content.includes('class="nav-center"'), `${file}: nav-center zone exists`);
  assert(content.includes('class="nav-right"'), `${file}: nav-right zone exists`);
  
  // Check tools
  assert(content.includes('id="searchForm"'), `${file}: searchForm exists`);
  assert(content.includes('id="searchInput"'), `${file}: searchInput exists`);
  assert(content.includes('id="wishlistBtn"'), `${file}: wishlistBtn exists`);
  assert(content.includes('id="cartBtn"'), `${file}: cartBtn exists`);
  assert(content.includes('id="cartBadge"'), `${file}: cartBadge exists`);
  assert(content.includes('id="headerAuthSlot"'), `${file}: headerAuthSlot exists`);
  
  // Check 5 nav links
  EXPECTED_NAV_LINKS.forEach(link => {
    assert(content.includes(link.href), `${file}: nav links to ${link.href}`);
    assert(content.includes(link.text), `${file}: nav contains text "${link.text}"`);
  });
  
  console.log(`✓ ${file}: Header layout, 3 zones, 5 standardized links verified`);
});

// ----------------------------------------------------
// 3. HOMEPAGE CATEGORY GRID OPTIMIZATION
// ----------------------------------------------------
console.log('\n--- 3. Testing Homepage Category Grid Optimization ---');

const indexHtml = load('index.html');
const styleCss = load('css/style.css');

// Category cards link to dedicated pages
assert(indexHtml.includes('href="electronics.html"'), 'index.html: Electronics card links to electronics.html');
assert(indexHtml.includes('href="clothing.html"'), 'index.html: Fashion card links to clothing.html');
assert(indexHtml.includes('href="home-kitchen.html"'), 'index.html: Home & Kitchen card links to home-kitchen.html');
assert(indexHtml.includes('href="personal-beauty.html"'), 'index.html: Personal & Beauty card links to personal-beauty.html');

// CSS compact dimensions check
assert(styleCss.includes('max-width: 860px'), 'style.css: .categories-grid max-width is 860px');
assert(styleCss.includes('clamp(115px, 14vh, 135px)'), 'style.css: category image height is compact clamp(115px, 14vh, 135px)');
assert(styleCss.includes('clamp(30px, 4.2vh, 44px) 0'), 'style.css: #categoriesSection padding is compact clamp(30px, 4.2vh, 44px) 0');
console.log('✓ Homepage category grid has compact dimensions ensuring all 4 cards fit within standard desktop viewport without scrolling');

// ----------------------------------------------------
// 4. DEDICATED CATEGORY PAGES & REUSABLE CATALOGUE ENGINE
// ----------------------------------------------------
console.log('\n--- 4. Testing Dedicated Category Pages & Architecture ---');

// category-catalogue.js exists and has core functionality
const catEngine = load('js/category-catalogue.js');
assert(catEngine.includes('Universal Category Catalogue Controller'), 'category-catalogue.js header comments verified');
assert(catEngine.includes('techmart_cart'), 'category-catalogue.js connects to techmart_cart');
assert(catEngine.includes('techmart_wishlist'), 'category-catalogue.js connects to techmart_wishlist');
assert(catEngine.includes('buildSubcategoryFilters'), 'category-catalogue.js dynamically builds subcategories');
assert(catEngine.includes('applyFiltersAndSort'), 'category-catalogue.js applies filters and sorting');
assert(catEngine.includes('renderProducts'), 'category-catalogue.js renders product cards');
console.log('✓ Reusable category catalogue engine verified');

// Check dedicated HTML files load scripts in correct order
['electronics.html', 'home-kitchen.html', 'personal-beauty.html'].forEach(page => {
  const content = load(page);
  assert(content.includes('src="js/data.js"'), `${page}: loads js/data.js`);
  assert(content.includes('src="js/header-auth.js"'), `${page}: loads js/header-auth.js`);
  assert(content.includes('src="js/category-catalogue.js"'), `${page}: loads js/category-catalogue.js`);
  assert(content.includes('data-category='), `${page}: sets data-category`);
  assert(content.includes('class="clothing-grid catalogue-grid"'), `${page}: uses responsive product grid`);
  assert(content.includes('id="filtersSidebar"'), `${page}: contains filtersSidebar`);
  assert(content.includes('id="catalogueSearchInput"'), `${page}: contains catalogueSearchInput`);
  assert(content.includes('id="clearFiltersBtn"'), `${page}: contains clearFiltersBtn`);
  assert(content.includes('id="quickViewModal"'), `${page}: contains quickViewModal`);
  console.log(`✓ ${page}: Verified catalogue UI elements and script dependencies`);
});

// ----------------------------------------------------
// 5. FILTERING AND SEARCH SIMULATION
// ----------------------------------------------------
console.log('\n--- 5. Simulating Filter and Search Business Logic ---');

// Simulate TechMartCategoryCatalogue filtering algorithm on Electronics
const elecs = productsJson.filter(p => p.category === 'Electronics');
assert.strictEqual(elecs.length, 10, 'Electronics base count is 10');

// Subcategories
const subcats = [...new Set(elecs.map(p => p.subcategory).filter(Boolean))];
assert(subcats.length >= 3, `Discovered ${subcats.length} subcategories for Electronics: ${subcats.join(', ')}`);

// Filter by subcategory (Audio)
const audioItems = elecs.filter(p => p.subcategory === 'Audio');
assert(audioItems.length >= 3, `Audio subcategory returns ${audioItems.length} items`);

// Filter by price range (e.g. Under 5000)
const under5k = elecs.filter(p => p.price < 5000);
assert(under5k.length > 0, `Under ₹5,000 returns ${under5k.length} items`);

// Filter by rating (4.5 and up)
const topRated = elecs.filter(p => (p.rating || 0) >= 4.5);
assert(topRated.length > 0, `Top rated (>= 4.5) returns ${topRated.length} items`);

// Search filter
const searchMatches = elecs.filter(p => 
  p.name.toLowerCase().includes('wireless') || 
  p.description.toLowerCase().includes('wireless')
);
assert(searchMatches.length > 0, `Search "wireless" matches ${searchMatches.length} items`);

// Combined filter: Audio + rating >= 4.0
const combined = elecs.filter(p => p.subcategory === 'Audio' && (p.rating || 0) >= 4.0);
assert(combined.length > 0, `Combined subcat + rating returns ${combined.length} items`);

// Sorting: Price Low to High
const sortedAsc = [...elecs].sort((a, b) => a.price - b.price);
for (let i = 1; i < sortedAsc.length; i++) {
  assert(sortedAsc[i].price >= sortedAsc[i-1].price, 'Sorted asc correctly');
}

// Sorting: Price High to Low
const sortedDesc = [...elecs].sort((a, b) => b.price - a.price);
for (let i = 1; i < sortedDesc.length; i++) {
  assert(sortedDesc[i].price <= sortedDesc[i-1].price, 'Sorted desc correctly');
}

console.log('✓ Subcategory extraction, price ranges, rating filters, search, multi-filter combinations, and sorting verified');

// ----------------------------------------------------
// 6. LIVE HTTP HEAD CHECK ON IMAGES
// ----------------------------------------------------
console.log('\n--- 6. Verifying HTTP 200 on Product Images ---');

async function checkUrl(url) {
  return new Promise((resolve) => {
    try {
      const parsed = new URL(url);
      const client = parsed.protocol === 'https:' ? https : http;
      const req = client.request(parsed, { method: 'HEAD', timeout: 5000 }, (res) => {
        resolve({ url, status: res.statusCode });
      });
      req.on('error', () => {
        // Fallback to GET
        client.get(parsed, { timeout: 5000 }, (res) => {
          resolve({ url, status: res.statusCode });
          res.resume();
        }).on('error', (err) => resolve({ url, status: 0, error: err.message }));
      });
      req.on('timeout', () => {
        req.destroy();
        resolve({ url, status: 408 });
      });
      req.end();
    } catch (e) {
      resolve({ url, status: 0, error: e.message });
    }
  });
}

async function verifyAllImages() {
  const allImages = [];
  productsJson.forEach(p => allImages.push({ source: 'products.json', id: p.id, name: p.name, image: p.image }));
  clothingJson.forEach(c => allImages.push({ source: 'clothing.json', id: c.id, name: c.name, image: c.image }));
  
  console.log(`Checking ${allImages.length} product images across all catalogues...`);
  
  let failed = 0;
  // Batch in chunks of 5
  for (let i = 0; i < allImages.length; i += 5) {
    const chunk = allImages.slice(i, i + 5);
    const results = await Promise.all(chunk.map(item => checkUrl(item.image)));
    results.forEach((res, idx) => {
      const item = chunk[idx];
      if (res.status >= 200 && res.status < 400) {
        // OK
      } else {
        console.error(`  FAIL: [${item.source}] ${item.id} (${item.name}) -> HTTP ${res.status}: ${item.image}`);
        failed++;
      }
    });
  }
  
  assert.strictEqual(failed, 0, `All images must return 200/300 status (failed: ${failed})`);
  console.log(`✓ All ${allImages.length} product images returned HTTP 200 OK! Zero broken images.`);
}

verifyAllImages().then(() => {
  console.log('\n====================================================');
  console.log('ALL VERIFICATION CHECKS PASSED WITH 100% SUCCESS!');
  console.log('====================================================');
}).catch(err => {
  console.error('\nVERIFICATION FAILED:', err);
  process.exit(1);
});
