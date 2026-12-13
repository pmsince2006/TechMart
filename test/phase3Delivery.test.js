/**
 * TechMart Test Suite — Phase 3: Free Haversine Warehouse Selection & Delivery Estimation Tests
 * Covers: Haversine math, nearest warehouse selection without Google Maps API keys,
 * inactive exclusion, insufficient/split stock, multi-product & multi-size carts,
 * unsupported & invalid city handling, empty cart, non-reservation guarantee,
 * and server-side checkout revalidation.
 */

const { request } = require('./helpers');
const { seedWarehouses } = require('../backend/scripts/seedWarehouses');
const Warehouse = require('../backend/models/Warehouse');
const Product = require('../backend/models/Product');
const InventoryReservation = require('../backend/models/InventoryReservation');
const deliveryService = require('../backend/services/deliveryService');

async function runPhase3DeliveryTests(assert, { adminCookie, customerCookie }) {
  console.log('\n--- 15. Testing Phase 3 Free Warehouse Selection & Haversine Delivery ---');

  const prevMapsKey = process.env.GOOGLE_MAPS_API_KEY;
  delete process.env.GOOGLE_MAPS_API_KEY;

  await seedWarehouses();
  await Promise.all([
    Warehouse.findOneAndUpdate({ warehouseId: 'wh_delhi' }, { $set: { isActive: true, latitude: null, longitude: null, processingTimeHours: 24 } }),
    Warehouse.findOneAndUpdate({ warehouseId: 'wh_hyderabad' }, { $set: { isActive: true, latitude: null, longitude: null, processingTimeHours: 24 } }),
    Warehouse.findOneAndUpdate({ warehouseId: 'wh_kolkata' }, { $set: { isActive: true, latitude: null, longitude: null, processingTimeHours: 24 } })
  ]);

  await Product.findOneAndUpdate(
    { customId: 'prod-p3-a' },
    {
      $set: {
        customId: 'prod-p3-a',
        name: 'Phase 3 Primary Hub Item',
        category: 'Electronics',
        price: 3200,
        inStock: true,
        isArchived: false,
        image: '/images/products/p3a.jpg',
        warehouseInventory: [
          { warehouseId: 'wh_delhi', available: 5, reserved: 0 },
          { warehouseId: 'wh_hyderabad', available: 2, reserved: 0 },
          { warehouseId: 'wh_kolkata', available: 5, reserved: 0 }
        ]
      }
    },
    { upsert: true }
  );

  await Product.findOneAndUpdate(
    { customId: 'prod-p3-b' },
    {
      $set: {
        customId: 'prod-p3-b',
        name: 'Phase 3 Kolkata Exclusive Item',
        category: 'Electronics',
        price: 1800,
        inStock: true,
        isArchived: false,
        image: '/images/products/p3b.jpg',
        warehouseInventory: [
          { warehouseId: 'wh_delhi', available: 0, reserved: 0 },
          { warehouseId: 'wh_hyderabad', available: 0, reserved: 0 },
          { warehouseId: 'wh_kolkata', available: 4, reserved: 0 }
        ]
      }
    },
    { upsert: true }
  );

  await Product.findOneAndUpdate(
    { customId: 'cloth-p3-multi' },
    {
      $set: {
        customId: 'cloth-p3-multi',
        name: 'Phase 3 Multi Size Jacket',
        catalogType: 'clothing',
        category: 'Fashion',
        department: 'Men',
        clothingType: 'Jackets',
        sizes: ['M', 'L'],
        price: 2500,
        inStock: true,
        isArchived: false,
        image: '/images/products/p3c.jpg',
        warehouseInventory: [
          { warehouseId: 'wh_delhi', available: 5, reserved: 0 },
          { warehouseId: 'wh_hyderabad', available: 3, reserved: 0 },
          { warehouseId: 'wh_kolkata', available: 0, reserved: 0 }
        ]
      }
    },
    { upsert: true }
  );

  const baseAddr = {
    fullName: 'Phase Three Customer',
    phone: '9876543210',
    addressLine1: '100 Bandra Kurla Complex',
    city: 'Mumbai',
    state: 'Maharashtra',
    postalCode: '400051',
    country: 'India'
  };

  // 15.1 Haversine math check
  const mumbaiToHyd = deliveryService.calculateHaversineDistanceKm(19.0760, 72.8777, 17.3850, 78.4867);
  const mumbaiToDel = deliveryService.calculateHaversineDistanceKm(19.0760, 72.8777, 28.6139, 77.2090);
  assert(
    mumbaiToHyd > 550 && mumbaiToHyd < 700 && mumbaiToDel > 1050 && mumbaiToHyd < mumbaiToDel,
    'Haversine formula accurately computes Mumbai->Hyderabad (~622 km) closer than Mumbai->Delhi (~1148 km)'
  );

  // 15.2 Nearest eligible warehouse selection without Google Maps API keys
  const mumbaiRes = await request({ path: '/api/delivery/estimate', method: 'POST', headers: { Cookie: customerCookie } }, {
    shippingAddress: baseAddr,
    items: [{ productId: 'prod-p3-a', quantity: 1 }]
  });
  assert(
    mumbaiRes.statusCode === 200 &&
    mumbaiRes.body.citySupported === true &&
    mumbaiRes.body.estimationMethod === 'haversine_city_estimate' &&
    mumbaiRes.body.selectedWarehouse.warehouseId === 'wh_hyderabad' &&
    mumbaiRes.body.distanceKm === null &&
    mumbaiRes.body.straightLineDistanceKm > 550 &&
    mumbaiRes.body.indicativeDistanceKm > mumbaiRes.body.straightLineDistanceKm &&
    mumbaiRes.body.estimatedDeliveryWindow.includes('indicative'),
    'Mumbai selects nearest eligible Hyderabad hub using free Haversine model (without misreporting distanceKm as live road distance)'
  );

  const jaipurRes = await request({ path: '/api/delivery/estimate', method: 'POST', headers: { Cookie: customerCookie } }, {
    shippingAddress: { ...baseAddr, city: 'Jaipur', state: 'Rajasthan', postalCode: '302001' },
    items: [{ productId: 'prod-p3-a', quantity: 1 }]
  });
  assert(
    jaipurRes.statusCode === 200 && jaipurRes.body.selectedWarehouse.warehouseId === 'wh_delhi',
    'Jaipur destination selects nearest Delhi warehouse via free Haversine calculation'
  );

  const bbsrRes = await request({ path: '/api/delivery/estimate', method: 'POST', headers: { Cookie: customerCookie } }, {
    shippingAddress: { ...baseAddr, city: 'Bhubaneswar', state: 'Odisha', postalCode: '751001' },
    items: [{ productId: 'prod-p3-a', quantity: 1 }]
  });
  assert(
    bbsrRes.statusCode === 200 && bbsrRes.body.selectedWarehouse.warehouseId === 'wh_kolkata',
    'Bhubaneswar destination selects nearest Kolkata warehouse via free Haversine calculation'
  );

  // 15.3 Insufficient stock at nearest hub (Mumbai wants qty 3, Hyderabad only has 2 -> picks Delhi!)
  const partialRes = await request({ path: '/api/delivery/estimate', method: 'POST', headers: { Cookie: customerCookie } }, {
    shippingAddress: baseAddr,
    items: [{ productId: 'prod-p3-a', quantity: 3 }]
  });
  assert(
    partialRes.statusCode === 200 && partialRes.body.selectedWarehouse.warehouseId === 'wh_delhi',
    'When nearest hub lacks full quantity (2 < 3), Haversine selects next nearest eligible hub (Delhi)'
  );

  // 15.4 Inactive warehouse excluded cleanly (deactivate Delhi -> Mumbai qty 3 picks Kolkata)
  await Warehouse.findOneAndUpdate({ warehouseId: 'wh_delhi' }, { $set: { isActive: false } });
  const inactiveDelRes = await request({ path: '/api/delivery/estimate', method: 'POST', headers: { Cookie: customerCookie } }, {
    shippingAddress: baseAddr,
    items: [{ productId: 'prod-p3-a', quantity: 3 }]
  });
  assert(
    inactiveDelRes.statusCode === 200 && inactiveDelRes.body.selectedWarehouse.warehouseId === 'wh_kolkata',
    'Inactive warehouse (Delhi) is excluded and next eligible active hub (Kolkata) is chosen'
  );
  await Warehouse.findOneAndUpdate({ warehouseId: 'wh_delhi' }, { $set: { isActive: true } });

  // 15.5 Multiple products in cart & multi-size same product aggregation
  const multiProdRes = await request({ path: '/api/delivery/estimate', method: 'POST', headers: { Cookie: customerCookie } }, {
    shippingAddress: baseAddr,
    items: [
      { productId: 'prod-p3-a', quantity: 1 },
      { productId: 'prod-p3-b', quantity: 1 }
    ]
  });
  assert(
    multiProdRes.statusCode === 200 &&
    multiProdRes.body.selectedWarehouse.warehouseId === 'wh_kolkata' &&
    multiProdRes.body.eligibleWarehouseCount === 1,
    'Multi-product cart selects only warehouse holding ALL items (Kolkata)'
  );

  const multiSizeRes = await request({ path: '/api/delivery/estimate', method: 'POST', headers: { Cookie: customerCookie } }, {
    shippingAddress: baseAddr,
    items: [
      { productId: 'cloth-p3-multi', size: 'M', quantity: 2 },
      { productId: 'cloth-p3-multi', size: 'L', quantity: 2 } // total 4 -> Hyderabad only has 3, must pick Delhi!
    ]
  });
  assert(
    multiSizeRes.statusCode === 200 && multiSizeRes.body.selectedWarehouse.warehouseId === 'wh_delhi',
    'Multi-size lines for same product aggregate quantities (2+2=4 > Hyderabad 3) and pick Delhi'
  );

  // 15.6 Split / impossible cart across warehouses & out-of-stock rejection
  const splitCartRes = await request({ path: '/api/delivery/estimate', method: 'POST', headers: { Cookie: customerCookie } }, {
    shippingAddress: baseAddr,
    items: [
      { productId: 'cloth-p3-multi', size: 'M', quantity: 1 }, // Delhi / Hyderabad only (Kolkata 0)
      { productId: 'prod-p3-b', quantity: 1 } // Kolkata only
    ]
  });
  assert(splitCartRes.statusCode === 400, 'Cart impossible to fulfill from one single warehouse rejected cleanly with 400');

  // 15.7 Empty cart & invalid city input & unsupported city fallback
  const emptyCartRes = await request({ path: '/api/delivery/estimate', method: 'POST', headers: { Cookie: customerCookie } }, {
    shippingAddress: baseAddr,
    items: []
  });
  assert(emptyCartRes.statusCode === 400, 'Empty cart estimation request returns 400');

  const badCityRes = await request({ path: '/api/delivery/estimate', method: 'POST', headers: { Cookie: customerCookie } }, {
    shippingAddress: { ...baseAddr, city: '12345' },
    items: [{ productId: 'prod-p3-a', quantity: 1 }]
  });
  assert(badCityRes.statusCode === 400, 'Invalid numeric city input is rejected cleanly with 400');

  const unsupCityRes = await request({ path: '/api/delivery/estimate', method: 'POST', headers: { Cookie: customerCookie } }, {
    shippingAddress: { ...baseAddr, city: 'UnknownVillageX', state: 'Unknown', postalCode: '500099' },
    items: [{ productId: 'prod-p3-a', quantity: 1 }]
  });
  assert(
    unsupCityRes.statusCode === 200 &&
    unsupCityRes.body.citySupported === false &&
    unsupCityRes.body.estimationMethod === 'city_fallback_unlisted' &&
    unsupCityRes.body.indicativeDistanceKm === null &&
    unsupCityRes.body.fallbackReason.includes('not in the supported'),
    'Unsupported destination returns clear non-misleading fallback message without invented distance'
  );

  // 15.8 Estimation NEVER reserves inventory
  const resCountBeforeOrder = await InventoryReservation.countDocuments({ 'items.productId': 'prod-p3-a' });
  const prodABefore = await Product.findOne({ customId: 'prod-p3-a' });
  assert(
    resCountBeforeOrder === 0 &&
    prodABefore.warehouseInventory.every(w => w.reserved === 0),
    'Multiple delivery estimation requests create zero inventory reservations'
  );

  // 15.9 Server ignores client-spoofed warehouseAllocation & revalidates during checkout
  const codOrderRes = await request({ path: '/api/orders', method: 'POST', headers: { Cookie: customerCookie } }, {
    items: [{ productId: 'prod-p3-a', quantity: 1 }],
    shippingAddress: baseAddr,
    selectedWarehouseId: 'wh_kolkata', // should be ignored by authoritative backend selection
    warehouseAllocation: { warehouseId: 'wh_kolkata' },
    idempotencyKey: 'idem_p3_reval_1'
  });
  assert(
    codOrderRes.statusCode === 201 &&
    codOrderRes.body.order.warehouseAllocation.warehouseId === 'wh_hyderabad' &&
    codOrderRes.body.order.warehouseAllocation.estimationMethod === 'haversine_city_estimate' &&
    codOrderRes.body.order.warehouseAllocation.indicativeDistanceKm > 0,
    'Checkout ignores spoofed warehouse and stores authoritative Haversine allocation snapshot'
  );

  // Stock depleted below checkout demand between estimate and checkout triggers 400 revalidation error
  await request({ path: '/api/warehouses/inventory/prod-p3-a', method: 'PUT', headers: { Cookie: adminCookie } }, {
    warehouseInventory: [
      { warehouseId: 'wh_delhi', available: 0 },
      { warehouseId: 'wh_hyderabad', available: 0 },
      { warehouseId: 'wh_kolkata', available: 0 }
    ]
  });
  const staleCheckoutRes = await request({ path: '/api/orders', method: 'POST', headers: { Cookie: customerCookie } }, {
    items: [{ productId: 'prod-p3-a', quantity: 1 }],
    shippingAddress: baseAddr,
    idempotencyKey: 'idem_p3_reval_depleted'
  });
  assert(staleCheckoutRes.statusCode === 400, 'Checkout revalidates stock server-side and rejects when stock becomes depleted');

  // Cleanup Phase 3 fixtures
  await InventoryReservation.deleteMany({ orderId: codOrderRes.body.order.orderId });
  await Product.deleteMany({ customId: { $in: ['prod-p3-a', 'prod-p3-b', 'cloth-p3-multi'] } });
  if (prevMapsKey === undefined) delete process.env.GOOGLE_MAPS_API_KEY; else process.env.GOOGLE_MAPS_API_KEY = prevMapsKey;
}

module.exports = runPhase3DeliveryTests;
