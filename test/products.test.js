/**
 * TechMart Test Suite — Products REST API & CRUD Tests
 * Demonstrates: Full CRUD, Filtering, Sorting, Pagination, Input Validation
 */

const { request } = require('./helpers');

async function runProductTests(assert, { adminCookie }) {
  console.log('\n--- 3. Testing Products REST API & CRUD ---');

  // 3.1 Public GET /api/products
  const allRes = await request({ path: '/api/products', method: 'GET' });
  assert(allRes.statusCode === 200 && Array.isArray(allRes.body), 'GET /api/products returns 200 with product array');
  const initialCount = allRes.body.length;
  assert(initialCount > 0, 'Products catalog is populated');

  // 3.2 Public GET /api/categories
  const catRes = await request({ path: '/api/categories', method: 'GET' });
  assert(catRes.statusCode === 200 && Array.isArray(catRes.body), 'GET /api/categories returns categories array');

  // 3.3 Public GET /api/clothing
  const clothRes = await request({ path: '/api/clothing', method: 'GET' });
  assert(clothRes.statusCode === 200 && Array.isArray(clothRes.body), 'GET /api/clothing returns clothing catalog array');

  // 3.4 Filtering by Category
  const electroRes = await request({ path: '/api/products?category=Electronics', method: 'GET' });
  assert(electroRes.statusCode === 200 && electroRes.body.every(p => p.category.toLowerCase() === 'electronics'), 'Query ?category=Electronics correctly filters items');

  // 3.5 Searching by Keyword
  const searchRes = await request({ path: '/api/products?search=Headphones', method: 'GET' });
  assert(searchRes.statusCode === 200 && searchRes.body.some(p => p.name.includes('Headphones')), 'Query ?search=Headphones matches relevant product names');

  // 3.6 Price Range Filtering
  const priceRes = await request({ path: '/api/products?minPrice=5000&maxPrice=15000', method: 'GET' });
  assert(priceRes.statusCode === 200 && priceRes.body.every(p => p.price >= 5000 && p.price <= 15000), 'Query ?minPrice=5000&maxPrice=15000 filters within price boundaries');

  // 3.7 Sorting
  const sortRes = await request({ path: '/api/products?sortBy=price-asc', method: 'GET' });
  assert(sortRes.statusCode === 200 && Number(sortRes.body[0].price) <= Number(sortRes.body[sortRes.body.length - 1].price), 'Query ?sortBy=price-asc returns ascending price order');

  // 3.8 Pagination Envelope
  const pageRes = await request({ path: '/api/products?page=1&limit=2', method: 'GET' });
  assert(pageRes.statusCode === 200 && pageRes.body.success === true, 'Pagination request returns structured envelope');
  assert(pageRes.body.page === 1 && pageRes.body.limit === 2, 'Pagination metadata reflects requested page and limit');
  assert(pageRes.body.data.length <= 2, 'Data slice conforms to limit=2');

  // 3.9 Validation: Invalid Query Params
  const badPageRes = await request({ path: '/api/products?page=-5', method: 'GET' });
  assert(badPageRes.statusCode === 400 && badPageRes.body.success === false, 'Invalid page query param returns 400 Bad Request');

  // 3.10 Admin Create Product
  const newProductPayload = {
    name: 'Artisan Mechanical Numpad',
    category: 'Electronics',
    subcategory: 'Computer Gear',
    price: 3499,
    description: 'CNC aluminum wireless macro pad'
  };

  const createRes = await request({
    path: '/api/products',
    method: 'POST',
    headers: { Cookie: adminCookie }
  }, newProductPayload);
  assert(createRes.statusCode === 201 && createRes.body.success === true, 'Admin POST /api/products creates product');
  const newProdId = createRes.body.product.id;
  assert(Boolean(newProdId), 'Created product receives unique ID');

  // 3.11 GET Single Product by ID
  const singleRes = await request({ path: `/api/products/${newProdId}`, method: 'GET' });
  assert(singleRes.statusCode === 200 && singleRes.body.product.id === newProdId, 'GET /api/products/:id retrieves single product');

  // 3.12 GET Non-existent Product ID
  const notFoundProdRes = await request({ path: '/api/products/non-existent-id-999', method: 'GET' });
  assert(notFoundProdRes.statusCode === 404, 'GET non-existent product returns 404 Not Found');

  // 3.13 Admin Full Update (PUT)
  const putPayload = {
    name: 'Artisan Mechanical Numpad Pro',
    category: 'Electronics',
    price: 3999,
    description: 'Updated with RGB lighting'
  };
  const putRes = await request({
    path: `/api/products/${newProdId}`,
    method: 'PUT',
    headers: { Cookie: adminCookie }
  }, putPayload);
  assert(putRes.statusCode === 200 && putRes.body.product.name === 'Artisan Mechanical Numpad Pro', 'Admin PUT /api/products/:id fully updates product');

  // 3.14 Admin Partial Update (PATCH)
  const patchPayload = { price: 3799 };
  const patchRes = await request({
    path: `/api/products/${newProdId}`,
    method: 'PATCH',
    headers: { Cookie: adminCookie }
  }, patchPayload);
  assert(patchRes.statusCode === 200 && patchRes.body.product.price === 3799, 'Admin PATCH /api/products/:id updates partial field');

  // 3.15 Product Creation Validation Failures
  const badPriceRes = await request({
    path: '/api/products',
    method: 'POST',
    headers: { Cookie: adminCookie }
  }, { name: 'Faulty Product', category: 'General', price: -50 });
  assert(badPriceRes.statusCode === 400 && badPriceRes.body.errors.some(e => e.includes('non-negative')), 'Product with negative price rejected with 400');

  // 3.16 Admin Delete Product
  const deleteRes = await request({
    path: `/api/products/${newProdId}`,
    method: 'DELETE',
    headers: { Cookie: adminCookie }
  });
  assert(deleteRes.statusCode === 200 && deleteRes.body.success === true, 'Admin DELETE /api/products/:id removes product');

  // Verify deletion
  const verifyDel = await request({ path: `/api/products/${newProdId}`, method: 'GET' });
  assert(verifyDel.statusCode === 404, 'Deleted product is no longer accessible (404)');

  return { testProductId: 'prod-1' };
}

module.exports = runProductTests;
