const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('--- RUNNING HOMEPAGE UI INTEGRITY TESTS ---');

const html = fs.readFileSync(path.join(__dirname, '../frontend/index.html'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, '../frontend/css/style.css'), 'utf8');
const dataJs = fs.readFileSync(path.join(__dirname, '../frontend/js/data.js'), 'utf8');
const appJs = fs.readFileSync(path.join(__dirname, '../frontend/js/app.js'), 'utf8');

// 1. Promo bar completely removed
assert(!html.includes('class="promo-bar"'), 'Promo bar class should not exist in index.html');
assert(!html.includes('FREE SHIPPING ON ELIGIBLE ORDERS'), 'Promo announcement text should be removed');
assert(!html.includes('id="languageSelect"'), 'languageSelect should be removed');
assert(!html.includes('id="currencySelect"'), 'currencySelect should be removed');
console.log('✓ 1. Promo bar completely removed');

// 2. Header layout
assert(html.includes('class="site-header" id="siteHeader"'), 'siteHeader element exists');
assert(html.includes('class="nav-left"'), 'nav-left exists');
assert(html.includes('class="brand-logo"'), 'brand-logo exists');
assert(html.includes('TECHMART'), 'brand-logo text is TECHMART');
assert(html.includes('class="nav-center"'), 'nav-center exists');
assert(html.includes('class="nav-right"'), 'nav-right exists');

// Check 5 nav links
assert(!html.includes('<li><a href="#categoriesSection" class="nav-link">Shop by Category</a></li>'), '"Shop by Category" nav button removed');
assert(html.includes('Home</a>'), 'Home link exists');
assert(html.includes('Electronics</a>'), 'Electronics link exists');
assert(html.includes('Fashion</a>'), 'Fashion link exists');
assert(html.includes('Home & Kitchen</a>'), 'Home & Kitchen link exists');
assert(html.includes('Personal & Beauty Care</a>'), 'Personal & Beauty Care link exists');
console.log('✓ 2. Header reorganized into Left, Center, Right with 5 specific links');

// Check preserved tools
assert(html.includes('id="searchForm"'), 'searchForm preserved');
assert(html.includes('id="searchInput"'), 'searchInput preserved');
assert(html.includes('id="wishlistBtn"'), 'wishlistBtn preserved');
assert(html.includes('id="cartBtn"'), 'cartBtn preserved');
assert(html.includes('id="cartBadge"'), 'cartBadge preserved');
assert(html.includes('id="headerAuthSlot"'), 'headerAuthSlot preserved');
console.log('✓ 3. Search, Wishlist, Cart, Login tools preserved with existing IDs');

// 3. Hero section
assert(html.includes('Curated Collection • 2026'), 'Hero tag preserved');
assert(html.includes('Everything You Need.<br />'), 'Hero heading preserved');
assert(html.includes('<em>All in One Place.</em>'), 'Hero heading italic preserved');
assert(html.includes('id="heroShopNowBtn"'), 'Shop Now button preserved');
assert(html.includes('id="heroExploreCategoriesBtn"'), 'Explore Categories button preserved');
assert(!html.includes('class="hero-metrics"'), 'hero-metrics container completely removed');
assert(!html.includes('50K+'), '50K+ happy customers statistic removed');
assert(!html.includes('4.9 / 5'), '4.9/5 verified rating statistic removed');
assert(!html.includes('100% AUTHENTIC TECH'), '100% authentic tech statistic removed');
console.log('✓ 4. Hero section copy/buttons preserved and statistics section removed');

// Hero fashion image & adapted floating card
assert(html.includes('photo-1490481651871-ab68de25d43d'), 'Fashion editorial image URL is used');
assert(!html.includes('Acoustic Pro X Edition'), 'Headphones name removed from floating card');
assert(!html.includes('Active Noise Cancelling • 38h Battery'), 'Headphones specs removed');
assert(!html.includes('₹14,999'), 'Fabricated headphones price removed from floating card');
assert(html.includes('Editorial Collection'), 'Generic fashion collection label used');
console.log('✓ 5. Hero image replaced with fashion editorial & floating card adapted without fake specs/prices');

// 4. Categories data & 2x2 grid
// Execute dataJs in a sandbox to inspect window.SAMPLE_CATEGORIES
const vm = require('vm');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(dataJs, sandbox);

const cats = sandbox.window.SAMPLE_CATEGORIES;
assert(Array.isArray(cats), 'SAMPLE_CATEGORIES is an array');
assert.strictEqual(cats.length, 4, 'SAMPLE_CATEGORIES has exactly 4 items');
assert.strictEqual(cats[0].name, 'Electronics', 'Row 1, Col 1 is Electronics');
assert.strictEqual(cats[1].name, 'Fashion', 'Row 1, Col 2 is Fashion');
assert.strictEqual(cats[2].name, 'Home & Kitchen', 'Row 2, Col 1 is Home & Kitchen');
assert.strictEqual(cats[3].name, 'Personal & Beauty Care', 'Row 2, Col 2 is Personal & Beauty Care');
console.log('✓ 6. Category dataset has EXACTLY 4 categories in 2x2 order: Electronics, Fashion, Home & Kitchen, Personal & Beauty Care');

// Check CSS grid rules
assert(css.includes('grid-template-columns: repeat(2, 1fr)'), 'CSS specifies 2 columns for categories grid');
assert(css.includes('clamp(115px, 14vh, 135px)'), 'Compact category card height');
assert(css.includes('object-fit: cover'), 'object-fit: cover used');
assert(css.includes('@media (max-width: 640px)'), 'Mobile responsive breakpoint present for single column');
console.log('✓ 7. CSS layout matches 2-column, 2-row grid with responsive single-column mobile collapsing');

// Check product dataset preservation
const prods = sandbox.window.SAMPLE_PRODUCTS;
assert(Array.isArray(prods) && prods.length >= 12, 'Original products preserved');
for (let i = 1; i <= 12; i++) {
  assert(prods.find(p => p.id === `prod-${i}`), `Original prod-${i} preserved`);
}
console.log('✓ 8. Original product catalog preserved intact');

console.log('\nALL HOMEPAGE UI INTEGRITY TESTS PASSED SUCCESSFULLY!');
