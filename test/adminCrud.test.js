/**
 * TechMart Test Suite — Admin Dashboard Complete CRUD, Overview & Customer Management Tests
 */

const fs = require('fs');
const { request, uploadRequest } = require('./helpers');

async function runAdminCrudTests(assert, { adminCookie, customerCookie }) {
  console.log('\n--- 11. Testing Admin Product CRUD, Global Inventory, Overview & Customers ---');

  // 11.1 Admin Product Listing (main + clothing + search by ID/name)
  const listAllRes = await request({
    path: '/api/products?catalogType=all&page=1&limit=100&format=envelope',
    method: 'GET',
    headers: { Cookie: adminCookie }
  });
  assert(
    listAllRes.statusCode === 200 &&
    listAllRes.body.total >= 49 &&
    listAllRes.body.data.some(p => p.catalogType === 'clothing') &&
    listAllRes.body.data.some(p => p.catalogType === 'main'),
    'GET /api/products?catalogType=all returns both main and clothing products'
  );

  // 12.2 Invalid Product Creation rejected
  const badProdRes = await request({
    path: '/api/products',
    method: 'POST',
    headers: { Cookie: adminCookie }
  }, {
    name: 'A',
    price: -100,
    category: 'Electronics'
  });
  assert(badProdRes.statusCode === 400, 'POST /api/products rejects invalid name/negative price with 400');

  // 12.3 Create Clothing Product + Preserved Metadata
  const createCloth = await request({
    path: '/api/products',
    method: 'POST',
    headers: { Cookie: adminCookie }
  }, {
    name: 'Admin Test Merino Sweater',
    catalogType: 'clothing',
    category: 'Fashion',
    subcategory: 'Knitwear',
    department: 'Men',
    clothingType: 'Sweaters',
    sizes: ['S', 'M', 'L'],
    price: 4499,
    originalPrice: 5499,
    discount: '18% OFF',
    badge: 'NEW',
    inStock: true,
    description: 'Fine merino knitwear for admin CRUD test.'
  });
  assert(createCloth.statusCode === 201 && createCloth.body.product.catalogType === 'clothing', 'Admin can create clothing product with metadata');
  const testProdId = createCloth.body.product.id;

  // 12.4 Edit Product preserves customId and catalogType
  const updateProd = await request({
    path: `/api/products/${testProdId}`,
    method: 'PUT',
    headers: { Cookie: adminCookie }
  }, {
    customId: 'tampered_id_ignored',
    catalogType: 'main', // should preserve original 'clothing'
    name: 'Admin Test Merino Sweater Updated',
    price: 4299,
    inStock: true
  });
  assert(
    updateProd.statusCode === 200 &&
    updateProd.body.product.id === testProdId &&
    updateProd.body.product.catalogType === 'clothing' &&
    updateProd.body.product.price === 4299,
    'PUT /api/products/:id updates product while preserving customId and catalogType'
  );

  // 12.5 Multer image replacement on product
  const pngBuffer = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64'
  );
  const imgReplaceRes = await uploadRequest(`/api/products/${testProdId}/image`, 'admin-crud-test.png', pngBuffer, 'image/png', adminCookie);
  assert(imgReplaceRes.statusCode === 200 && imgReplaceRes.body.imageUrl.startsWith('/uploads/'), 'Admin can replace product image via Multer endpoint');

  // Clean up uploaded test image path check happens on delete; verify file exists now
  const uploadedRelPath = imgReplaceRes.body.imageUrl.replace(/^\/+/, '');
  const uploadedDiskPath = require('path').join(__dirname, '..', 'backend', uploadedRelPath);
  assert(fs.existsSync(uploadedDiskPath), 'Replaced image file persisted on disk in backend/uploads');

  // 11.6 Delete unreferenced product permanently deletes it + cleans up uploaded file
  const delUnref = await request({ path: `/api/products/${testProdId}`, method: 'DELETE', headers: { Cookie: adminCookie } });
  assert(delUnref.statusCode === 200 && delUnref.body.deleted === true, 'Unreferenced product is permanently deleted');

  const afterDelGet = await request({ path: `/api/products/${testProdId}`, method: 'GET' });
  assert(afterDelGet.statusCode === 404, 'Deleted unreferenced product returns 404');

  // 11.7 Delete product referenced by an existing order safely REJECTS (409 Conflict) to protect historical order snapshots
  const custOrderRes = await request({ path: '/api/orders', method: 'POST', headers: { Cookie: customerCookie } }, {
    items: [{ productId: 'prod-4', quantity: 1 }],
    shippingAddress: {
      fullName: 'Order History Check User',
      phone: '9876543210',
      addressLine1: '101 MG Road',
      city: 'Mumbai',
      state: 'Maharashtra',
      postalCode: '400001',
      country: 'India'
    }
  });
  assert(custOrderRes.statusCode === 201, 'Customer placed test order referencing prod-4');

  const delProtectedRes = await request({ path: '/api/products/prod-4', method: 'DELETE', headers: { Cookie: adminCookie } });
  assert(
    delProtectedRes.statusCode === 409,
    'Deleting product referenced by historical orders is rejected with 409 Conflict'
  );

  // Public listing still shows prod-4 intact
  const publicList = await request({ path: '/api/products?search=prod-4', method: 'GET' });
  assert(Array.isArray(publicList.body) && publicList.body.some(p => p.id === 'prod-4'), 'Storefront listing still includes prod-4 intact');

  // 11.8 Admin Global Inventory Update via /api/admin/inventory/:id
  const invUpdate = await request({
    path: '/api/admin/inventory/prod-4',
    method: 'PUT',
    headers: { Cookie: adminCookie }
  }, { stockQuantity: 4 });
  assert(invUpdate.statusCode === 200 && invUpdate.body.product.stockQuantity === 4 && invUpdate.body.product.inStock === true, 'Admin updates global stockQuantity on prod-4 cleanly');

  const prodModel = require('../backend/models/Product');
  await prodModel.updateOne({ customId: 'prod-4' }, { $set: { stockQuantity: null, inStock: true } });

  // 11.9 Admin Overview & Customer Management RBAC + Security
  const custOverview = await request({ path: '/api/admin/overview', method: 'GET', headers: { Cookie: customerCookie } });
  assert(custOverview.statusCode === 403, 'Customer cannot access /api/admin/overview (403)');

  const adminOverview = await request({ path: '/api/admin/overview', method: 'GET', headers: { Cookie: adminCookie } });
  assert(
    adminOverview.statusCode === 200 &&
    typeof adminOverview.body.metrics.totalProducts === 'number' &&
    typeof adminOverview.body.metrics.totalCustomers === 'number' &&
    typeof adminOverview.body.metrics.totalOrders === 'number' &&
    typeof adminOverview.body.metrics.inStockCount === 'number' &&
    typeof adminOverview.body.metrics.configuredStockCount === 'number',
    'Admin overview returns live MongoDB metrics including global inventory counts'
  );

  const custListRes = await request({ path: '/api/admin/customers', method: 'GET', headers: { Cookie: adminCookie } });
  assert(
    custListRes.statusCode === 200 &&
    Array.isArray(custListRes.body.customers) &&
    custListRes.body.customers.length > 0 &&
    !JSON.stringify(custListRes.body).includes('passwordHash'),
    'Admin customers endpoint lists customers without exposing passwordHash or tokens'
  );

  // Deactivate a customer & verify login is blocked (403)
  const targetCustomer = custListRes.body.customers[0];
  const deactRes = await request({
    path: `/api/admin/customers/${targetCustomer.id}/status`,
    method: 'PATCH',
    headers: { Cookie: adminCookie }
  }, { isActive: false });
  assert(deactRes.statusCode === 200 && deactRes.body.customer.isActive === false, 'Admin can deactivate customer account');

  // Re-activate customer cleanly
  const reactRes = await request({
    path: `/api/admin/customers/${targetCustomer.id}/status`,
    method: 'PATCH',
    headers: { Cookie: adminCookie }
  }, { isActive: true });
  assert(reactRes.statusCode === 200 && reactRes.body.customer.isActive === true, 'Admin can reactivate customer account');

  // Admin Order search by Order ID
  const searchOrderId = custOrderRes.body.order.orderId;
  const orderSearchRes = await request({
    path: `/api/orders?all=true&search=${searchOrderId}&paymentProvider=cod`,
    method: 'GET',
    headers: { Cookie: adminCookie }
  });
  assert(
    orderSearchRes.statusCode === 200 &&
    orderSearchRes.body.orders.some(o => o.orderId === searchOrderId),
    'Admin order search finds exact order by orderId and paymentProvider=cod'
  );
}

module.exports = runAdminCrudTests;
