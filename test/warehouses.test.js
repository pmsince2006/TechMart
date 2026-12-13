/**
 * TechMart Test Suite — Multi-Warehouse, Inventory & Concurrent Reservation Tests
 */

const { request } = require('./helpers');
const { seedWarehouses } = require('../backend/scripts/seedWarehouses');
const Warehouse = require('../backend/models/Warehouse');
const Product = require('../backend/models/Product');
const InventoryReservation = require('../backend/models/InventoryReservation');
const warehouseService = require('../backend/services/warehouseService');

async function runWarehouseTests(assert, { adminCookie, customerCookie }) {
  console.log('\n--- 9. Testing Multi-Warehouse & Inventory Reservations ---');

  // 9.1 Idempotent warehouse seeding (Delhi, Hyderabad, Kolkata)
  await seedWarehouses();
  await seedWarehouses(); // Run a second time to assert zero duplicates
  const whCount = await Warehouse.countDocuments();
  assert(whCount === 3, 'Warehouse seeding is strictly idempotent (exactly 3 hubs: Delhi, Hyderabad, Kolkata)');

  // 9.2 Customer RBAC guard on warehouse & stock endpoints
  const custWhList = await request({ path: '/api/warehouses', method: 'GET', headers: { Cookie: customerCookie } });
  assert(custWhList.statusCode === 403, 'Customer cannot list admin warehouses endpoint (403 Forbidden)');

  const custStockUpdate = await request({ path: '/api/warehouses/inventory/prod-1', method: 'PUT', headers: { Cookie: customerCookie } }, {
    warehouseInventory: [{ warehouseId: 'wh_delhi', available: 10 }]
  });
  assert(custStockUpdate.statusCode === 403, 'Customer cannot update warehouse inventory (403 Forbidden)');

  // 9.3 Admin warehouse inspection & validation
  const adminWhList = await request({ path: '/api/warehouses', method: 'GET', headers: { Cookie: adminCookie } });
  assert(adminWhList.statusCode === 200 && adminWhList.body.warehouses.length === 3, 'Admin can list all 3 warehouses');

  const invalidLatRes = await request({ path: '/api/warehouses/wh_delhi', method: 'PUT', headers: { Cookie: adminCookie } }, {
    latitude: 999
  });
  assert(invalidLatRes.statusCode === 400, 'Warehouse update rejects invalid latitude > 90 with 400');

  // 9.4 Admin stock update & validation
  const badStock = await request({ path: '/api/warehouses/inventory/prod-1', method: 'PUT', headers: { Cookie: adminCookie } }, {
    warehouseInventory: [{ warehouseId: 'wh_delhi', available: -5 }]
  });
  assert(badStock.statusCode === 400, 'Admin inventory update rejects negative stock quantities');

  const okStock = await request({ path: '/api/warehouses/inventory/prod-1', method: 'PUT', headers: { Cookie: adminCookie } }, {
    warehouseInventory: [
      { warehouseId: 'wh_delhi', available: 2 },
      { warehouseId: 'wh_hyderabad', available: 0 },
      { warehouseId: 'wh_kolkata', available: 1 }
    ]
  });
  assert(okStock.statusCode === 200 && okStock.body.product.inStock === true, 'Admin successfully updates per-warehouse stock for prod-1');

  // Set prod-2 stock exclusively in Kolkata (2 units) and Delhi (0 units) -> tests single-warehouse fulfillment!
  await request({ path: '/api/warehouses/inventory/prod-2', method: 'PUT', headers: { Cookie: adminCookie } }, {
    warehouseInventory: [
      { warehouseId: 'wh_delhi', available: 0 },
      { warehouseId: 'wh_hyderabad', available: 0 },
      { warehouseId: 'wh_kolkata', available: 2 }
    ]
  });

  // 9.5 Single-warehouse complete-cart fulfillment verification
  const eligibleSplit = await warehouseService.findEligibleWarehousesForItems([
    { productId: 'prod-1', quantity: 2 }, // Only Delhi has 2
    { productId: 'prod-2', quantity: 1 }  // Only Kolkata has 2
  ]);
  assert(eligibleSplit.length === 0, 'Rejects split-warehouse fulfillment when no single warehouse holds full cart');

  const eligibleSingle = await warehouseService.findEligibleWarehousesForItems([
    { productId: 'prod-1', quantity: 1 },
    { productId: 'prod-2', quantity: 1 }
  ]);
  assert(eligibleSingle.length === 1 && eligibleSingle[0].warehouseId === 'wh_kolkata', 'Selects only single warehouse capable of fulfilling full cart (Kolkata)');

  // 9.6 Concurrent stock reservations (no negative inventory!)
  // Delhi has 2 units of prod-1. Attempt 2 concurrent reservations of 2 units each -> exactly 1 succeeds, 1 fails!
  const [resA, resB] = await Promise.allSettled([
    warehouseService.reserveInventoryForOrder({
      orderId: 'ord_conc_A',
      userId: 'usr_conc_1',
      warehouseId: 'wh_delhi',
      items: [{ productId: 'prod-1', quantity: 2 }],
      commitImmediately: false
    }),
    warehouseService.reserveInventoryForOrder({
      orderId: 'ord_conc_B',
      userId: 'usr_conc_2',
      warehouseId: 'wh_delhi',
      items: [{ productId: 'prod-1', quantity: 2 }],
      commitImmediately: false
    })
  ]);
  const fulfilledCount = [resA, resB].filter(r => r.status === 'fulfilled').length;
  const rejectedCount = [resA, resB].filter(r => r.status === 'rejected').length;
  assert(fulfilledCount === 1 && rejectedCount === 1, 'Concurrent reservations prevent overselling (1 succeeds, 1 fails)');

  const prodAfterConc = await Product.findOne({ customId: 'prod-1' });
  const delhiEntry = prodAfterConc.warehouseInventory.find(w => w.warehouseId === 'wh_delhi');
  assert(delhiEntry.available === 0 && delhiEntry.reserved === 2, 'No negative stock; Delhi available=0, reserved=2');

  // 9.7 Duplicate reservation handling on same orderId returns existing safely
  const winner = resA.status === 'fulfilled' ? resA.value : resB.value;
  const dupRes = await warehouseService.reserveInventoryForOrder({
    orderId: winner.orderId,
    userId: winner.userId,
    warehouseId: 'wh_delhi',
    items: [{ productId: 'prod-1', quantity: 2 }]
  });
  assert(dupRes.reservationId === winner.reservationId, 'Duplicate reservation call returns existing reservation idempotently');

  // 9.8 Reservation expiration restores units back to available
  await InventoryReservation.findOneAndUpdate(
    { reservationId: winner.reservationId },
    { $set: { expiresAt: new Date(Date.now() - 10000) } }
  );
  const expiredReleased = await warehouseService.releaseExpiredReservations();
  assert(expiredReleased === 1, 'Expired reservation cleanup releases 1 stale reservation');

  const prodAfterExpiry = await Product.findOne({ customId: 'prod-1' });
  const delhiRestored = prodAfterExpiry.warehouseInventory.find(w => w.warehouseId === 'wh_delhi');
  assert(delhiRestored.available === 2 && delhiRestored.reserved === 0, 'Expired reservation cleanly restored available stock back to 2');

  // Clean up test inventory overrides so later tests run cleanly
  await Product.updateMany({ customId: { $in: ['prod-1', 'prod-2'] } }, { $set: { warehouseInventory: [], inStock: true } });
}

module.exports = runWarehouseTests;
