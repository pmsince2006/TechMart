/**
 * TechMart Test Suite — Simplified Global Inventory & Removal Verification
 */

const { request } = require('./helpers');
const Product = require('../backend/models/Product');
const Order = require('../backend/models/Order');
const orderService = require('../backend/services/orderService');

async function runGlobalInventoryTests(assert, { adminCookie, customerCookie }) {
  console.log('\n--- 9. Testing Simplified Global Inventory & Removed Warehouse/Delivery/Archive Routes ---');

  // 9.1 Verify obsolete warehouse, delivery, and archive routes are unmounted (404)
  const [whRoute, delRoute, archRoute] = await Promise.all([
    request({ path: '/api/warehouses', method: 'GET', headers: { Cookie: adminCookie } }),
    request({ path: '/api/delivery/estimate', method: 'POST', headers: { Cookie: customerCookie } }, {}),
    request({ path: '/api/products/prod-1/archive', method: 'PATCH', headers: { Cookie: adminCookie } }, { isArchived: true })
  ]);
  assert(whRoute.statusCode === 404, 'Obsolete /api/warehouses route is removed (404)');
  assert(delRoute.statusCode === 404, 'Obsolete /api/delivery/estimate route is removed (404)');
  assert(archRoute.statusCode === 404, 'Obsolete /api/products/:id/archive route is removed (404)');

  // 9.2 Global Inventory Admin RBAC
  const unauthInv = await request({ path: '/api/admin/inventory', method: 'GET' });
  const custInv = await request({ path: '/api/admin/inventory', method: 'GET', headers: { Cookie: customerCookie } });
  const custStockPut = await request({
    path: '/api/admin/inventory/prod-1',
    method: 'PUT',
    headers: { Cookie: customerCookie }
  }, { stockQuantity: 10 });
  assert(unauthInv.statusCode === 401, 'Unauthenticated GET /api/admin/inventory rejected with 401');
  assert(custInv.statusCode === 403 && custStockPut.statusCode === 403, 'Customer access to global inventory APIs rejected with 403');

  // 9.3 Admin updates global stock quantity + validation
  const negStock = await request({
    path: '/api/admin/inventory/prod-1',
    method: 'PUT',
    headers: { Cookie: adminCookie }
  }, { stockQuantity: -2 });
  const floatStock = await request({
    path: '/api/admin/inventory/prod-1',
    method: 'PUT',
    headers: { Cookie: adminCookie }
  }, { stockQuantity: 2.5 });
  assert(negStock.statusCode === 400 && floatStock.statusCode === 400, 'Rejects negative or non-integer stockQuantity with 400');

  const setLow = await request({
    path: '/api/admin/inventory/prod-1',
    method: 'PUT',
    headers: { Cookie: adminCookie }
  }, { stockQuantity: 3 });
  assert(setLow.statusCode === 200 && setLow.body.product.stockQuantity === 3 && setLow.body.product.inStock === true, 'Admin sets global stockQuantity=3 cleanly');

  const setZero = await request({
    path: '/api/admin/inventory/prod-2',
    method: 'PUT',
    headers: { Cookie: adminCookie }
  }, { stockQuantity: 0 });
  assert(setZero.statusCode === 200 && setZero.body.product.stockQuantity === 0 && setZero.body.product.inStock === false, 'Setting stockQuantity=0 automatically marks product out of stock');

  // 9.4 Inventory Filters & Summary Stats
  const lowList = await request({ path: '/api/admin/inventory?status=low', method: 'GET', headers: { Cookie: adminCookie } });
  const outList = await request({ path: '/api/admin/inventory?status=out', method: 'GET', headers: { Cookie: adminCookie } });
  assert(
    lowList.statusCode === 200 &&
    lowList.body.stats.lowStockCount >= 1 &&
    lowList.body.products.some(p => p.id === 'prod-1'),
    'Low stock filter returns prod-1 (stockQuantity=3 <= 5)'
  );
  assert(
    outList.statusCode === 200 &&
    outList.body.stats.outOfStockCount >= 1 &&
    outList.body.products.some(p => p.id === 'prod-2'),
    'Out of stock filter returns prod-2 (stockQuantity=0)'
  );

  // Restore prod-2 stock & test atomic checkout + insufficient stock + restock
  await request({ path: '/api/admin/inventory/prod-2', method: 'PUT', headers: { Cookie: adminCookie } }, { stockQuantity: 5 });

  const addr = {
    fullName: 'Global Stock Buyer',
    phone: '9876543210',
    addressLine1: '15 Park Street',
    city: 'Mumbai',
    state: 'Maharashtra',
    postalCode: '400001',
    country: 'India'
  };

  // Excess quantity fails cleanly with zero stock change
  const overReq = await request({ path: '/api/orders', method: 'POST', headers: { Cookie: customerCookie } }, {
    items: [{ productId: 'prod-1', quantity: 4 }],
    shippingAddress: addr
  });
  const afterOverReq = await Product.findOne({ customId: 'prod-1' });
  assert(overReq.statusCode === 400 && afterOverReq.stockQuantity === 3, 'Order exceeding global stockQuantity is rejected (400) with zero deduction');

  // Valid order deducts stockQuantity atomically and omits warehouse allocation
  const okOrder = await request({ path: '/api/orders', method: 'POST', headers: { Cookie: customerCookie } }, {
    items: [{ productId: 'prod-1', quantity: 2 }],
    shippingAddress: addr,
    idempotencyKey: 'idem_global_inv_1'
  });
  const afterOkOrder = await Product.findOne({ customId: 'prod-1' });
  assert(
    okOrder.statusCode === 201 &&
    okOrder.body.order.warehouseAllocation === null &&
    afterOkOrder.stockQuantity === 1,
    'COD checkout succeeds with null warehouseAllocation and deducts global stock (3 -> 1)'
  );

  // Cancelling order restores stock once cleanly
  const cancRes = await request({
    path: `/api/orders/${okOrder.body.order.orderId}/status`,
    method: 'PATCH',
    headers: { Cookie: adminCookie }
  }, { orderStatus: 'cancelled' });
  const afterCancel = await Product.findOne({ customId: 'prod-1' });
  const ordDoc = await Order.findOne({ orderId: okOrder.body.order.orderId });
  await orderService.releaseOrderReservation(ordDoc);
  const afterRepeatRelease = await Product.findOne({ customId: 'prod-1' });
  assert(
    cancRes.statusCode === 200 &&
    afterCancel.stockQuantity === 3 &&
    afterRepeatRelease.stockQuantity === 3,
    'Order cancellation restores global stockQuantity cleanly (1 -> 3) and prevents duplicate restock'
  );

  // Reset prod-1 & prod-2 back to general unconfigured stockQuantity: null for downstream suites
  await Product.updateMany(
    { customId: { $in: ['prod-1', 'prod-2'] } },
    { $set: { stockQuantity: null, inStock: true } }
  );
}

module.exports = runGlobalInventoryTests;
