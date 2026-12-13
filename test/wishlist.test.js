/**
 * TechMart Test Suite — Wishlist & Cross-User Security Tests
 * Demonstrates: Authenticated endpoints, Duplicate prevention, Cross-user isolation,
 * and Referential integrity checks against Product collection
 */

const { request } = require('./helpers');

async function runWishlistTests(assert) {
  console.log('\n--- 6. Testing Wishlist & Cross-User Security ---');

  // 6.1 Unauthorized requests must return 401
  const unauthGet = await request({ path: '/api/wishlist', method: 'GET' });
  assert(unauthGet.statusCode === 401, 'Unauthenticated GET /api/wishlist rejected with 401');

  const unauthPost = await request({ path: '/api/wishlist', method: 'POST' }, { productId: 'prod-1' });
  assert(unauthPost.statusCode === 401, 'Unauthenticated POST /api/wishlist rejected with 401');

  const unauthDelete = await request({ path: '/api/wishlist/prod-1', method: 'DELETE' });
  assert(unauthDelete.statusCode === 401, 'Unauthenticated DELETE /api/wishlist/:id rejected with 401');

  // Register Customer A
  const regResA = await request({ path: '/api/auth/register', method: 'POST' }, {
    name: 'Customer Alpha',
    email: 'alpha.wishlist@test.com',
    password: 'Password123!',
    confirmPassword: 'Password123!'
  });
  const cookieA = regResA.headers['set-cookie'].find(c => c.includes('techmart_token')).split(';')[0];

  // Register Customer B (for cross-user testing)
  const regResB = await request({ path: '/api/auth/register', method: 'POST' }, {
    name: 'Customer Beta',
    email: 'beta.wishlist@test.com',
    password: 'Password123!',
    confirmPassword: 'Password123!'
  });
  const cookieB = regResB.headers['set-cookie'].find(c => c.includes('techmart_token')).split(';')[0];

  // 6.2 Authenticated empty wishlist retrieval
  const emptyResA = await request({ path: '/api/wishlist', method: 'GET', headers: { Cookie: cookieA } });
  assert(emptyResA.statusCode === 200 && emptyResA.body.success === true, 'Authenticated GET /api/wishlist returns 200');
  assert(Array.isArray(emptyResA.body.wishlist) && emptyResA.body.wishlist.length === 0, 'New user wishlist is initially empty');

  // 6.3 Invalid Product ID validation (empty or missing)
  const invalidPost = await request({ path: '/api/wishlist', method: 'POST', headers: { Cookie: cookieA } }, {});
  assert(invalidPost.statusCode === 400 && invalidPost.body.success === false, 'POST /api/wishlist with missing productId returns 400');

  // 6.4 Non-existent product validation (returns 404)
  const notFoundPost = await request({ path: '/api/wishlist', method: 'POST', headers: { Cookie: cookieA } }, { productId: 'prod-non-existent-9999' });
  assert(notFoundPost.statusCode === 404 && notFoundPost.body.success === false, 'POST /api/wishlist with nonexistent product returns 404');

  // 6.5 Add valid product to wishlist (e.g. prod-1)
  const addRes1 = await request({ path: '/api/wishlist', method: 'POST', headers: { Cookie: cookieA } }, { productId: 'prod-1' });
  assert(addRes1.statusCode === 200 && addRes1.body.success === true, 'POST /api/wishlist adds product and returns 200');
  assert(addRes1.body.wishlist.some(p => p.id === 'prod-1'), 'Wishlist response contains added product prod-1');
  assert(addRes1.body.product && addRes1.body.product.id === 'prod-1', 'Response contains sanitized product details');

  // 6.6 Duplicate item prevention
  const addDuplicate = await request({ path: '/api/wishlist', method: 'POST', headers: { Cookie: cookieA } }, { productId: 'prod-1' });
  assert(addDuplicate.statusCode === 200, 'POST duplicate product returns 200');
  const countProd1 = addDuplicate.body.wishlist.filter(p => p.id === 'prod-1').length;
  assert(countProd1 === 1, 'Duplicate product entry is strictly prevented');

  // 6.7 Add second item via param route POST /api/wishlist/:productId
  const addRes2 = await request({ path: '/api/wishlist/prod-2', method: 'POST', headers: { Cookie: cookieA } });
  assert(addRes2.statusCode === 200 && addRes2.body.wishlist.length === 2, 'POST /api/wishlist/:productId adds second item');

  // 6.8 Cross-user access isolation verification
  const getResB = await request({ path: '/api/wishlist', method: 'GET', headers: { Cookie: cookieB } });
  assert(getResB.statusCode === 200, 'Customer B can fetch their own wishlist');
  assert(getResB.body.wishlist.length === 0, 'Customer B cannot see Customer A items (Wishlist is isolated)');

  // Customer B removes prod-1 (which B does not have)
  const deleteB = await request({ path: '/api/wishlist/prod-1', method: 'DELETE', headers: { Cookie: cookieB } });
  assert(deleteB.statusCode === 200, 'Customer B delete operation succeeds safely');

  // Customer A's wishlist is still intact
  const verifyResA = await request({ path: '/api/wishlist', method: 'GET', headers: { Cookie: cookieA } });
  assert(verifyResA.body.wishlist.length === 2, "Customer B cannot delete from Customer A's wishlist");

  // 6.9 Customer A removes product
  const deleteResA = await request({ path: '/api/wishlist/prod-1', method: 'DELETE', headers: { Cookie: cookieA } });
  assert(deleteResA.statusCode === 200 && deleteResA.body.success === true, 'DELETE /api/wishlist/:productId returns 200');
  assert(!deleteResA.body.wishlist.some(p => p.id === 'prod-1'), 'Deleted product is removed from wishlist');
  assert(deleteResA.body.wishlist.length === 1 && deleteResA.body.wishlist[0].id === 'prod-2', 'Remaining wishlist items are preserved');
}

module.exports = runWishlistTests;
