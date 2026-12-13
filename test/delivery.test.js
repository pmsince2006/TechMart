/**
 * TechMart Test Suite — Google Maps Delivery Estimation & Route Selection Tests
 */

const { request } = require('./helpers');
const { seedWarehouses } = require('../backend/scripts/seedWarehouses');
const Warehouse = require('../backend/models/Warehouse');
const Product = require('../backend/models/Product');
const googleMapsService = require('../backend/services/googleMapsService');
const GeocodeCache = require('../backend/models/GeocodeCache');

async function runDeliveryTests(assert, { adminCookie, customerCookie }) {
  console.log('\n--- 10. Testing Google Maps Delivery Estimation & Warehouse Routing ---');

  await seedWarehouses();

  // Populate test-fixture coordinates on the 3 test warehouses inside isolated techmart_test
  await Promise.all([
    Warehouse.findOneAndUpdate({ warehouseId: 'wh_delhi' }, { $set: { isActive: true, latitude: 28.6139, longitude: 77.2090, processingTimeHours: 24 } }),
    Warehouse.findOneAndUpdate({ warehouseId: 'wh_hyderabad' }, { $set: { isActive: true, latitude: 17.3850, longitude: 78.4867, processingTimeHours: 24 } }),
    Warehouse.findOneAndUpdate({ warehouseId: 'wh_kolkata' }, { $set: { isActive: true, latitude: 22.5726, longitude: 88.3639, processingTimeHours: 24 } })
  ]);

  // Stock prod-1 in all 3 warehouses
  await request({ path: '/api/warehouses/inventory/prod-1', method: 'PUT', headers: { Cookie: adminCookie } }, {
    warehouseInventory: [
      { warehouseId: 'wh_delhi', available: 10 },
      { warehouseId: 'wh_hyderabad', available: 10 },
      { warehouseId: 'wh_kolkata', available: 10 }
    ]
  });

  const mumbaiAddress = {
    fullName: 'Dev Patel',
    phone: '9876543210',
    addressLine1: '12 Nariman Point',
    city: 'Mumbai',
    state: 'Maharashtra',
    postalCode: '400021',
    country: 'India'
  };

  // 10.1 Fallback when GOOGLE_MAPS_API_KEY is missing
  const prevApiKey = process.env.GOOGLE_MAPS_API_KEY;
  delete process.env.GOOGLE_MAPS_API_KEY;

  const missingKeyRes = await request({ path: '/api/delivery/estimate', method: 'POST', headers: { Cookie: customerCookie } }, {
    shippingAddress: mumbaiAddress,
    items: [{ productId: 'prod-1', quantity: 1 }]
  });
  assert(
    missingKeyRes.statusCode === 200 && missingKeyRes.body.fallbackUsed === true && missingKeyRes.body.distanceKm === null,
    'Missing GOOGLE_MAPS_API_KEY triggers configurable indicative fallback without inventing distanceKm'
  );

  // 10.2 Mock Google Geocoding + Compute Route Matrix (Mumbai -> Hyderabad fastest, Delhi 2nd, Kolkata 3rd)
  process.env.GOOGLE_MAPS_API_KEY = 'AIzaTestGoogleMapsMockKey';

  let geocodeCalls = 0;
  let routeMode = 'normal'; // 'normal' | 'zero_results' | 'no_route' | 'quota' | 'timeout'

  googleMapsService.setTestGoogleMapsFetch(async (url) => {
    if (url.includes('maps.googleapis.com/maps/api/geocode')) {
      geocodeCalls++;
      if (routeMode === 'zero_results') {
        return { ok: true, status: 200, json: async () => ({ status: 'ZERO_RESULTS', results: [] }) };
      }
      if (routeMode === 'quota') {
        return { ok: true, status: 200, json: async () => ({ status: 'OVER_QUERY_LIMIT' }) };
      }
      if (routeMode === 'timeout') {
        const err = new Error('Aborted');
        err.name = 'AbortError';
        throw err;
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          status: 'OK',
          results: [{ formatted_address: 'Nariman Point, Mumbai, Maharashtra 400021, India', geometry: { location: { lat: 18.9255, lng: 72.8242 } } }]
        })
      };
    }

    if (url.includes('routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix')) {
      if (routeMode === 'no_route') {
        return {
          ok: true,
          status: 200,
          json: async () => ([
            { originIndex: 0, destinationIndex: 0, condition: 'ROUTE_NOT_FOUND' },
            { originIndex: 1, destinationIndex: 0, condition: 'ROUTE_NOT_FOUND' },
            { originIndex: 2, destinationIndex: 0, condition: 'ROUTE_NOT_FOUND' }
          ])
        };
      }
      if (routeMode === 'quota') {
        return { ok: false, status: 429, json: async () => ({}) };
      }
      if (routeMode === 'timeout') {
        const err = new Error('Aborted');
        err.name = 'AbortError';
        throw err;
      }
      // Return realistic travel durations for active hubs: Hyderabad fastest (43200s = 12h), Delhi (79200s = 22h), Kolkata (108000s = 30h)
      return {
        ok: true,
        status: 200,
        json: async () => ([
          { originIndex: 0, destinationIndex: 0, condition: 'ROUTE_EXISTS', distanceMeters: 1412000, duration: '79200s' },
          { originIndex: 1, destinationIndex: 0, condition: 'ROUTE_EXISTS', distanceMeters: 710000, duration: '43200s' },
          { originIndex: 2, destinationIndex: 0, condition: 'ROUTE_EXISTS', distanceMeters: 1890000, duration: '108000s' }
        ])
      };
    }
    throw new Error('Unexpected fetch URL: ' + url);
  });

  // 10.3 Mumbai destination selects fastest eligible warehouse (Hyderabad)
  const mumbaiEst = await request({ path: '/api/delivery/estimate', method: 'POST', headers: { Cookie: customerCookie } }, {
    shippingAddress: mumbaiAddress,
    items: [{ productId: 'prod-1', quantity: 1 }]
  });
  assert(
    mumbaiEst.statusCode === 200 &&
    mumbaiEst.body.selectedWarehouse.warehouseId === 'wh_hyderabad' &&
    mumbaiEst.body.distanceKm === 710 &&
    mumbaiEst.body.roadDurationMinutes === 720,
    'Mumbai destination with 3 warehouses selects fastest eligible warehouse (Hyderabad, 710 km)'
  );
  assert(
    typeof mumbaiEst.body.estimatedDeliveryWindow === 'string' &&
    mumbaiEst.body.estimatedDeliveryWindow.includes('business days') &&
    mumbaiEst.body.isIndicativeEstimate === true,
    'Delivery window calculates courier business days cleanly and labels unconfigured transit model indicative'
  );

  // 10.4 Second request for same destination hits GeocodeCache (no extra Geocode API call!)
  const cachedEst = await request({ path: '/api/delivery/estimate', method: 'POST', headers: { Cookie: customerCookie } }, {
    shippingAddress: mumbaiAddress,
    items: [{ productId: 'prod-1', quantity: 1 }]
  });
  assert(cachedEst.statusCode === 200 && cachedEst.body.geocodeCacheHit === true && geocodeCalls === 1, 'GeocodeCache avoids redundant Google Geocoding API calls');

  // 10.5 Inactive fastest warehouse (Hyderabad inactive) -> picks next fastest active eligible (Delhi)!
  await Warehouse.findOneAndUpdate({ warehouseId: 'wh_hyderabad' }, { $set: { isActive: false } });
  // When Hyderabad is inactive, origins passed to Route Matrix are [wh_delhi (0), wh_kolkata (1)]
  googleMapsService.setTestGoogleMapsFetch(async (url) => {
    if (url.includes('computeRouteMatrix')) {
      return {
        ok: true,
        status: 200,
        json: async () => ([
          { originIndex: 0, destinationIndex: 0, condition: 'ROUTE_EXISTS', distanceMeters: 1412000, duration: '79200s' },
          { originIndex: 1, destinationIndex: 0, condition: 'ROUTE_EXISTS', distanceMeters: 1890000, duration: '108000s' }
        ])
      };
    }
    return { ok: true, status: 200, json: async () => ({ status: 'OK', results: [] }) };
  });

  const inactiveWhEst = await request({ path: '/api/delivery/estimate', method: 'POST', headers: { Cookie: customerCookie } }, {
    shippingAddress: mumbaiAddress,
    items: [{ productId: 'prod-1', quantity: 1 }]
  });
  assert(
    inactiveWhEst.statusCode === 200 && inactiveWhEst.body.selectedWarehouse.warehouseId === 'wh_delhi',
    'Excludes inactive fastest warehouse (Hyderabad) and selects next fastest active warehouse (Delhi)'
  );
  await Warehouse.findOneAndUpdate({ warehouseId: 'wh_hyderabad' }, { $set: { isActive: true } });

  // 10.6 Invalid address (ZERO_RESULTS) -> 400
  await GeocodeCache.deleteMany({});
  routeMode = 'zero_results';
  googleMapsService.setTestGoogleMapsFetch(async (url) => {
    if (url.includes('geocode')) {
      return { ok: true, status: 200, json: async () => ({ status: 'ZERO_RESULTS', results: [] }) };
    }
    return { ok: true, status: 200, json: async () => [] };
  });
  const invalidAddrEst = await request({ path: '/api/delivery/estimate', method: 'POST', headers: { Cookie: customerCookie } }, {
    shippingAddress: { ...mumbaiAddress, addressLine1: 'Nonexistent Place 000', postalCode: '400099' },
    items: [{ productId: 'prod-1', quantity: 1 }]
  });
  assert(invalidAddrEst.statusCode === 400, 'Invalid destination address (ZERO_RESULTS) rejected cleanly with 400');

  // 10.7 No route found -> 400
  googleMapsService.setTestGoogleMapsFetch(async (url) => {
    if (url.includes('geocode')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ status: 'OK', results: [{ formatted_address: 'Remote Island', geometry: { location: { lat: 11.0, lng: 92.0 } } }] })
      };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ([
        { originIndex: 0, destinationIndex: 0, condition: 'ROUTE_NOT_FOUND' },
        { originIndex: 1, destinationIndex: 0, condition: 'ROUTE_NOT_FOUND' },
        { originIndex: 2, destinationIndex: 0, condition: 'ROUTE_NOT_FOUND' }
      ])
    };
  });
  const noRouteEst = await request({ path: '/api/delivery/estimate', method: 'POST', headers: { Cookie: customerCookie } }, {
    shippingAddress: { ...mumbaiAddress, postalCode: '744101' },
    items: [{ productId: 'prod-1', quantity: 1 }]
  });
  assert(noRouteEst.statusCode === 400, 'No drivable route found returns clear 400 error');

  // 10.8 Quota exceeded -> graceful fallback indicative estimate (never fails checkout!)
  await GeocodeCache.deleteMany({});
  googleMapsService.setTestGoogleMapsFetch(async () => ({ ok: false, status: 429, json: async () => ({}) }));
  const quotaEst = await request({ path: '/api/delivery/estimate', method: 'POST', headers: { Cookie: customerCookie } }, {
    shippingAddress: mumbaiAddress,
    items: [{ productId: 'prod-1', quantity: 1 }]
  });
  assert(quotaEst.statusCode === 200 && quotaEst.body.fallbackUsed === true && quotaEst.body.distanceKm === null, 'Google quota exceeded falls back gracefully without inventing values');

  // 10.9 No eligible warehouse -> 400 insufficient inventory
  const noEligible = await request({ path: '/api/delivery/estimate', method: 'POST', headers: { Cookie: customerCookie } }, {
    shippingAddress: mumbaiAddress,
    items: [{ productId: 'prod-1', quantity: 999 }]
  });
  assert(noEligible.statusCode === 400 && noEligible.body.message.includes('sufficient stock'), 'Insufficient inventory across all warehouses returns 400');

  // Cleanup
  googleMapsService.setTestGoogleMapsFetch(null);
  if (prevApiKey === undefined) delete process.env.GOOGLE_MAPS_API_KEY; else process.env.GOOGLE_MAPS_API_KEY = prevApiKey;
  await Product.updateMany({ customId: 'prod-1' }, { $set: { warehouseInventory: [], inStock: true } });
}

module.exports = runDeliveryTests;
