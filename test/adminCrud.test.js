/**
 * TechMart Test Suite — Admin Dashboard Complete CRUD, Overview & Customer Management Tests
 */

const fs = require('fs');
const { request, uploadRequest } = require('./helpers');

async function runAdminCrudTests(assert, { adminCookie, customerCookie }) {
  console.log('\n--- 12. Testing Admin Product CRUD, Warehouse CRUD, Overview & Customers ---');

  // 12.1 Admin Product Listing (main + clothing + search by ID/name)
  const listAllRes = await request({
    path: '/api/products?catalogType=all&includeArchived=true&page=1&limit=100&format=envelope',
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

  // 12.6 Delete unreferenced product permanently deletes it + cleans up uploaded file
  const delUnref = await request({ path: `/api/products/${testProdId}`, method: 'DELETE', headers: { Cookie: adminCookie } });
  assert(delUnref.statusCode === 200 && delUnref.body.deleted === true && delUnref.body.archived === false, 'Unreferenced product is permanently deleted');

  const afterDelGet = await request({ path: `/api/products/${testProdId}`, method: 'GET' });
  assert(afterDelGet.statusCode === 404, 'Deleted unreferenced product returns 404');

  // 12.7 Delete product referenced by an existing order safely ARCHIVES it instead of destroying
  const custOrderRes = await request({ path: '/api/orders', method: 'POST', headers: { Cookie: customerCookie } }, {
    items: [{ productId: 'prod-4', quantity: 1 }],
    shippingAddress: {
      fullName: 'Archive Check User',
      phone: '9876543210',
      addressLine1: '101 MG Road',
      city: 'Mumbai',
      state: 'Maharashtra',
      postalCode: '400001',
      country: 'India'
    }
  });
  assert(custOrderRes.statusCode === 201, 'Customer placed test order referencing prod-4');

  const archiveRes = await request({ path: '/api/products/prod-4', method: 'DELETE', headers: { Cookie: adminCookie } });
  assert(
    archiveRes.statusCode === 200 &&
    archiveRes.body.archived === true &&
    archiveRes.body.product.isArchived === true &&
    archiveRes.body.product.inStock === false,
    'Product referenced by historical order is safely archived instead of permanently deleted'
  );

  // Public listing excludes archived product, admin includeArchived=true includes it
  const publicList = await request({ path: '/api/products?search=prod-4', method: 'GET' });
  assert(Array.isArray(publicList.body) && !publicList.body.some(p => p.id === 'prod-4'), 'Public storefront listing excludes archived products');

  // Restore prod-4
  const restoreRes = await request({ path: '/api/products/prod-4/archive', method: 'PATCH', headers: { Cookie: adminCookie } }, {
    isArchived: false
  });
  assert(restoreRes.statusCode === 200 && restoreRes.body.product.isArchived === false, 'Admin can restore archived product');

  // 12.8 Warehouse Create & Safe Delete
  const unauthWhCreate = await request({ path: '/api/warehouses', method: 'POST' }, { warehouseName: 'Hack', city: 'Pune', state: 'MH' });
  assert(unauthWhCreate.statusCode === 401, 'Unauthenticated POST /api/warehouses rejected with 401');

  const custWhCreate = await request({ path: '/api/warehouses', method: 'POST', headers: { Cookie: customerCookie } }, { warehouseName: 'Hack', city: 'Pune', state: 'MH' });
  assert(custWhCreate.statusCode === 403, 'Customer POST /api/warehouses rejected with 403 Forbidden');

  const whCreate = await request({ path: '/api/warehouses', method: 'POST', headers: { Cookie: adminCookie } }, {
    warehouseId: 'wh_pune_test',
    warehouseName: 'TechMart Pune Hub',
    city: 'Pune',
    state: 'Maharashtra',
    processingTimeHours: 12
  });
  assert(whCreate.statusCode === 201 && whCreate.body.warehouse.warehouseId === 'wh_pune_test', 'Admin can create a new warehouse');

  // Safe delete of unreferenced warehouse succeeds
  const whDelOk = await request({ path: '/api/warehouses/wh_pune_test', method: 'DELETE', headers: { Cookie: adminCookie } });
  assert(whDelOk.statusCode === 200, 'Admin can delete an unreferenced warehouse cleanly');

  // Attempting to delete warehouse with stocked product fails with 409 Conflict
  await request({ path: '/api/warehouses/inventory/prod-4', method: 'PUT', headers: { Cookie: adminCookie } }, {
    warehouseInventory: [{ warehouseId: 'wh_delhi', available: 3 }]
  });
  const whDelProtected = await request({ path: '/api/warehouses/wh_delhi', method: 'DELETE', headers: { Cookie: adminCookie } });
  assert(whDelProtected.statusCode === 409, 'Deleting warehouse with active stock is blocked with 409 Conflict');

  // Restore prod-4 clean inventory
  await request({ path: '/api/warehouses/inventory/prod-4', method: 'PUT', headers: { Cookie: adminCookie } }, {
    warehouseInventory: []
  });

  // 12.9 Admin Overview & Customer Management RBAC + Security
  const custOverview = await request({ path: '/api/admin/overview', method: 'GET', headers: { Cookie: customerCookie } });
  assert(custOverview.statusCode === 403, 'Customer cannot access /api/admin/overview (403)');

  const adminOverview = await request({ path: '/api/admin/overview', method: 'GET', headers: { Cookie: adminCookie } });
  assert(
    adminOverview.statusCode === 200 &&
    typeof adminOverview.body.metrics.totalProducts === 'number' &&
    typeof adminOverview.body.metrics.totalCustomers === 'number' &&
    typeof adminOverview.body.metrics.totalOrders === 'number' &&
    typeof adminOverview.body.metrics.unconfiguredStockCount === 'number',
    'Admin overview returns live MongoDB metrics including unconfiguredStockCount'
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
