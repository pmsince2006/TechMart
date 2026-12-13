/**
 * TechMart — Configurable Delivery Estimation & Warehouse Selection Service
 * Demonstrates: Google Maps Route Matrix Integration, Courier Transit Modeling,
 * Working Days / Holidays Arithmetic, Serviceability Rules, and Graceful Fallbacks.
 *
 * Important Engineering Principle:
 * Google road driving duration is NEVER shown directly as parcel delivery hours.
 * Road duration is combined with warehouse processing time, courier sorting/last-mile
 * buffers, daily courier driving hours, working days, and configured holidays.
 */

const config = require('../config/environment');
const Product = require('../models/Product');
const warehouseService = require('./warehouseService');
const googleMapsService = require('./googleMapsService');
const { lookupCityCoordinates, getSupportedCityNames } = require('../config/cityCoordinates');

const EARTH_RADIUS_KM = 6371;

function toRadians(deg) {
  return (deg * Math.PI) / 180;
}

/**
 * Calculates approximate straight-line (great-circle) distance in kilometers
 * between two lat/lng coordinates using the Haversine formula.
 */
function calculateHaversineDistanceKm(lat1, lng1, lat2, lng2) {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 10) / 10;
}

function getHaversineMultiplier() {
  const parsed = Number(process.env.HAVERSINE_DISTANCE_MULTIPLIER);
  return !isNaN(parsed) && parsed >= 1 && parsed <= 3 ? parsed : 1.25;
}

/**
 * Resolves coordinates for a warehouse:
 * Uses explicit configured warehouse lat/lng if available; otherwise city-level reference coordinates.
 */
function resolveWarehouseReferenceCoords(warehouse) {
  if (
    warehouse.coordinatesConfigured &&
    typeof warehouse.latitude === 'number' &&
    typeof warehouse.longitude === 'number'
  ) {
    return { lat: warehouse.latitude, lng: warehouse.longitude, source: 'warehouse_config' };
  }
  const cityCoord = lookupCityCoordinates(warehouse.city);
  if (cityCoord) {
    return { lat: cityCoord.lat, lng: cityCoord.lng, source: 'city_centroid' };
  }
  return null;
}

/**
 * Computes an indicative courier delivery window from straight-line/indicative city distance
 * and warehouse processing hours (clearly labeled as an estimate, not a guaranteed SLA).
 */
function calculateFreeDistanceDeliveryWindow({ indicativeDistanceKm, processingTimeHours = 24 }) {
  const handlingDays = Math.max(1, Math.round((Number(processingTimeHours) || 24) / 24));
  let transitMin = 1;
  let transitMax = 2;

  if (indicativeDistanceKm <= 50) {
    transitMin = 0;
    transitMax = 1;
  } else if (indicativeDistanceKm <= 500) {
    transitMin = 1;
    transitMax = 2;
  } else if (indicativeDistanceKm <= 1200) {
    transitMin = 2;
    transitMax = 3;
  } else {
    transitMin = 3;
    transitMax = 4;
  }

  const minDays = Math.max(1, handlingDays + transitMin);
  const maxDays = Math.max(minDays + 1, handlingDays + transitMax);
  const now = new Date();
  const minDate = addBusinessDays(now, minDays);
  const maxDate = addBusinessDays(now, maxDays);

  return {
    estimatedMinDays: minDays,
    estimatedMaxDays: maxDays,
    estimatedDeliveryWindow: `Estimated delivery window: ${minDays}–${maxDays} business days (indicative city-distance estimate)`,
    estimatedEarliestDate: minDate.toISOString(),
    estimatedLatestDate: maxDate.toISOString(),
    isIndicativeEstimate: true
  };
}

/**
 * Selects the nearest eligible active warehouse using free Haversine city calculation when supported,
 * or falls back cleanly with a non-misleading message when destination city is unlisted.
 */
function buildFreeDeliveryEstimate({ eligibleWarehouses, shippingAddress, fallbackReason }) {
  const destCityCoords = lookupCityCoordinates(shippingAddress.city);

  if (destCityCoords) {
    const multiplier = getHaversineMultiplier();
    const candidates = [];

    for (const wh of eligibleWarehouses) {
      const whCoords = resolveWarehouseReferenceCoords(wh);
      if (whCoords) {
        const straightKm = calculateHaversineDistanceKm(
          whCoords.lat,
          whCoords.lng,
          destCityCoords.lat,
          destCityCoords.lng
        );
        candidates.push({
          warehouse: wh,
          straightLineDistanceKm: straightKm,
          indicativeDistanceKm: Math.round(straightKm * multiplier * 10) / 10
        });
      }
    }

    if (candidates.length > 0) {
      candidates.sort((a, b) => a.straightLineDistanceKm - b.straightLineDistanceKm);
      const nearest = candidates[0];
      const window = calculateFreeDistanceDeliveryWindow({
        indicativeDistanceKm: nearest.indicativeDistanceKm,
        processingTimeHours: nearest.warehouse.processingTimeHours
      });

      return {
        serviceable: true,
        citySupported: true,
        estimationMethod: 'haversine_city_estimate',
        selectedWarehouse: {
          warehouseId: nearest.warehouse.warehouseId,
          warehouseName: nearest.warehouse.warehouseName,
          city: nearest.warehouse.city,
          state: nearest.warehouse.state
        },
        distanceKm: null, // Reserved strictly for live Google road distance
        roadDurationMinutes: null,
        straightLineDistanceKm: nearest.straightLineDistanceKm,
        indicativeDistanceKm: nearest.indicativeDistanceKm,
        distanceMultiplier: multiplier,
        estimatedMinDays: window.estimatedMinDays,
        estimatedMaxDays: window.estimatedMaxDays,
        estimatedDeliveryWindow: window.estimatedDeliveryWindow,
        estimatedEarliestDate: window.estimatedEarliestDate,
        estimatedLatestDate: window.estimatedLatestDate,
        isIndicativeEstimate: true,
        fallbackUsed: true,
        fallbackReason,
        eligibleWarehouseCount: eligibleWarehouses.length
      };
    }
  }

  // Destination city is outside the supported city coordinates list: return explicit safe fallback
  const fallbackWh = selectFallbackWarehouse(eligibleWarehouses, shippingAddress);
  const cityLabel = String(shippingAddress.city || '').trim();
  return {
    serviceable: true,
    citySupported: false,
    estimationMethod: 'city_fallback_unlisted',
    selectedWarehouse: {
      warehouseId: fallbackWh.warehouseId,
      warehouseName: fallbackWh.warehouseName,
      city: fallbackWh.city,
      state: fallbackWh.state
    },
    distanceKm: null,
    roadDurationMinutes: null,
    straightLineDistanceKm: null,
    indicativeDistanceKm: null,
    estimatedMinDays: 4,
    estimatedMaxDays: 7,
    estimatedDeliveryWindow: `Fallback estimate: 4–7 business days ('${cityLabel}' is outside supported city-distance zones)`,
    isIndicativeEstimate: true,
    fallbackUsed: true,
    fallbackReason: `Destination city '${cityLabel}' is not in the supported metro coordinates list. Showing conservative fallback window.`,
    supportedCities: getSupportedCityNames(),
    eligibleWarehouseCount: eligibleWarehouses.length
  };
}

/**
 * Checks optional PIN code serviceability rules (configurable via env DELIVERY_UNSERVICEABLE_PIN_PREFIXES)
 */
function checkPinServiceability(address) {
  const country = (address.country || 'India').trim();
  const cleanPin = (address.postalCode || '').replace(/\s+/g, '').trim();

  if (country.toLowerCase() === 'india') {
    if (!/^[1-9][0-9]{5}$/.test(cleanPin)) {
      const err = new Error('Please enter a valid 6-digit Indian PIN code (e.g. 400001).');
      err.status = 400;
      throw err;
    }

    const blockedPrefixesRaw = process.env.DELIVERY_UNSERVICEABLE_PIN_PREFIXES || '';
    const blockedPrefixes = blockedPrefixesRaw.split(',').map(s => s.trim()).filter(Boolean);
    for (const prefix of blockedPrefixes) {
      if (cleanPin.startsWith(prefix)) {
        return {
          serviceable: false,
          reason: `Delivery to PIN code ${cleanPin} is currently outside our serviceable zones.`
        };
      }
    }
  }

  return { serviceable: true, normalizedPin: cleanPin };
}

/**
 * Counts how many business days are required and returns estimated calendar date range
 * skipping non-working days (e.g. Sunday) and configured holiday dates (YYYY-MM-DD).
 */
function addBusinessDays(startDate, businessDaysToAdd) {
  const workingDaysSet = new Set(config.delivery.workingDays || [1, 2, 3, 4, 5, 6]);
  const holidaysSet = new Set(config.delivery.holidays || []);

  const cursor = new Date(startDate.getTime());
  let remaining = Math.max(1, Math.ceil(businessDaysToAdd));

  while (remaining > 0) {
    cursor.setDate(cursor.getDate() + 1);
    const dayOfWeek = cursor.getDay();
    const isoDate = cursor.toISOString().slice(0, 10);
    if (workingDaysSet.has(dayOfWeek) && !holidaysSet.has(isoDate)) {
      remaining--;
    }
  }

  return cursor;
}

/**
 * Converts road travel seconds + warehouse processing hours into a realistic courier delivery window
 */
function calculateDeliveryWindow({ roadDurationSeconds, processingTimeHours }) {
  const isModelConfigured = config.delivery.courierTransitModelConfigured;
  const maxDriveHoursPerDay = config.delivery.maxDrivingHoursPerDay || 8;
  const sortingHours = config.delivery.sortingBufferHours || 12;
  const lastMileHours = config.delivery.lastMileBufferHours || 12;

  const roadHours = (roadDurationSeconds || 0) / 3600;
  // Courier linehaul spans multiple hubs/rest windows -> convert road hours using daily courier driving capacity
  const linehaulDays = roadHours / maxDriveHoursPerDay;
  const handlingDays = ((Number(processingTimeHours) || 24) + sortingHours + lastMileHours) / 24;

  const rawDays = handlingDays + linehaulDays;
  const minDays = Math.max(1, Math.floor(rawDays));
  const maxDays = Math.max(minDays + 1, Math.ceil(rawDays + 1));

  const now = new Date();
  const minDate = addBusinessDays(now, minDays);
  const maxDate = addBusinessDays(now, maxDays);

  const labelPrefix = isModelConfigured ? 'Estimated delivery' : 'Indicative estimate';
  const windowLabel = `${labelPrefix}: ${minDays}–${maxDays} business days`;

  return {
    estimatedMinDays: minDays,
    estimatedMaxDays: maxDays,
    estimatedDeliveryWindow: windowLabel,
    estimatedEarliestDate: minDate.toISOString(),
    estimatedLatestDate: maxDate.toISOString(),
    isIndicativeEstimate: !isModelConfigured
  };
}

/**
 * Fallback city/state heuristic selector when live Google route calculation is unavailable
 * (NEVER invents distanceKm or roadDurationMinutes — sets them strictly to null).
 */
function selectFallbackWarehouse(eligibleWarehouses, shippingAddress) {
  const targetState = (shippingAddress.state || '').toLowerCase().trim();
  const targetCity = (shippingAddress.city || '').toLowerCase().trim();

  const cityMatch = eligibleWarehouses.find(w => w.city.toLowerCase() === targetCity);
  if (cityMatch) return cityMatch;

  const stateMatch = eligibleWarehouses.find(w => w.state.toLowerCase() === targetState);
  if (stateMatch) return stateMatch;

  return eligibleWarehouses[0];
}

/**
 * Main Delivery Estimation Orchestrator (used by POST /api/delivery/estimate and Checkout)
 */
async function estimateDelivery({ shippingAddress, items, strictAddressErrors = true }) {
  // 1. Validate customer address & PIN code
  if (!shippingAddress || typeof shippingAddress !== 'object') {
    const err = new Error('Shipping address is required for delivery estimation.');
    err.status = 400;
    throw err;
  }

  const requiredFields = [
    { key: 'addressLine1', label: 'Address line 1' },
    { key: 'city', label: 'City' },
    { key: 'state', label: 'State' },
    { key: 'postalCode', label: 'PIN / Postal code' }
  ];
  for (const field of requiredFields) {
    const val = shippingAddress[field.key];
    if (!val || typeof val !== 'string' || !val.trim()) {
      const err = new Error(`${field.label} is required.`);
      err.status = 400;
      throw err;
    }
  }

  const cleanCity = shippingAddress.city.trim();
  if (cleanCity.length < 2 || !/[a-zA-Z]{2,}/.test(cleanCity)) {
    const err = new Error('Please enter a valid city name (letters required, at least 2 characters).');
    err.status = 400;
    throw err;
  }

  const serviceability = checkPinServiceability(shippingAddress);
  if (!serviceability.serviceable) {
    return {
      serviceable: false,
      message: serviceability.reason,
      selectedWarehouse: null,
      distanceKm: null,
      roadDurationMinutes: null,
      estimatedDeliveryWindow: null,
      isIndicativeEstimate: true,
      fallbackUsed: false
    };
  }

  if (!Array.isArray(items) || items.length === 0) {
    const err = new Error('Cart items are required to check warehouse availability and delivery estimate.');
    err.status = 400;
    throw err;
  }

  // 2. Validate requested products exist and build normalized item list
  const normalizedItems = [];
  for (const raw of items) {
    const pid = raw.productId || raw.id;
    const qty = parseInt(raw.quantity !== undefined ? raw.quantity : 1, 10);
    if (!pid || isNaN(qty) || qty <= 0) {
      const err = new Error('Each item must specify a valid productId and positive quantity.');
      err.status = 400;
      throw err;
    }
    const prod = await Product.findOne({ customId: String(pid).trim() });
    if (!prod || prod.isArchived) {
      const err = new Error(`Product '${pid}' does not exist.`);
      err.status = 404;
      throw err;
    }
    normalizedItems.push({ productId: prod.customId, quantity: qty });
  }

  // 3. Find active warehouses capable of fulfilling the ENTIRE cart
  const eligibleWarehouses = await warehouseService.findEligibleWarehousesForItems(normalizedItems);
  if (eligibleWarehouses.length === 0) {
    const err = new Error('No single active warehouse currently has sufficient stock to fulfill your entire cart.');
    err.status = 400;
    throw err;
  }

  // 4. Filter eligible warehouses that have verified geographic coordinates configured
  const routedWarehouses = eligibleWarehouses.filter(w => w.coordinatesConfigured);

  // If Google Maps API is not configured or no eligible warehouse has verified coordinates -> free Haversine city estimate / safe fallback
  if (!config.googleMaps.isConfigured || routedWarehouses.length === 0) {
    const reason = !config.googleMaps.isConfigured
      ? 'Using free city-level Haversine distance calculation (Google Maps not required).'
      : 'Warehouse facility coordinates pending; using free city-level Haversine distance calculation.';

    return buildFreeDeliveryEstimate({
      eligibleWarehouses,
      shippingAddress,
      fallbackReason: reason
    });
  }

  // 5. Geocode destination & compute Route Matrix via Google Maps Platform
  try {
    const destCoords = await googleMapsService.geocodeAddress(shippingAddress);
    const matrixResults = await googleMapsService.computeRouteMatrix({
      origins: routedWarehouses,
      destination: destCoords
    });

    // Compare routes and select fastest eligible warehouse (lowest durationSeconds, tie-breaker distanceMeters)
    const validRoutes = matrixResults
      .filter((r) => r.condition === 'ROUTE_EXISTS' && typeof r.durationSeconds === 'number' && typeof r.distanceMeters === 'number')
      .map((r) => ({
        warehouse: routedWarehouses[r.originIndex],
        distanceMeters: r.distanceMeters,
        durationSeconds: r.durationSeconds
      }))
      .filter((r) => Boolean(r.warehouse));

    if (validRoutes.length === 0) {
      const err = new Error('No drivable delivery route could be found to the provided address.');
      err.code = 'NO_ROUTE_FOUND';
      err.status = 400;
      throw err;
    }

    validRoutes.sort((a, b) => {
      if (a.durationSeconds !== b.durationSeconds) {
        return a.durationSeconds - b.durationSeconds;
      }
      return a.distanceMeters - b.distanceMeters;
    });

    const fastest = validRoutes[0];
    const distanceKm = Math.round((fastest.distanceMeters / 1000) * 10) / 10;
    const roadDurationMinutes = Math.max(1, Math.round(fastest.durationSeconds / 60));

    const deliveryWindow = calculateDeliveryWindow({
      roadDurationSeconds: fastest.durationSeconds,
      processingTimeHours: fastest.warehouse.processingTimeHours
    });

    return {
      serviceable: true,
      citySupported: true,
      estimationMethod: 'google_routes',
      selectedWarehouse: {
        warehouseId: fastest.warehouse.warehouseId,
        warehouseName: fastest.warehouse.warehouseName,
        city: fastest.warehouse.city,
        state: fastest.warehouse.state
      },
      distanceKm,
      roadDurationMinutes,
      straightLineDistanceKm: null,
      indicativeDistanceKm: null,
      estimatedMinDays: deliveryWindow.estimatedMinDays,
      estimatedMaxDays: deliveryWindow.estimatedMaxDays,
      estimatedDeliveryWindow: deliveryWindow.estimatedDeliveryWindow,
      estimatedEarliestDate: deliveryWindow.estimatedEarliestDate,
      estimatedLatestDate: deliveryWindow.estimatedLatestDate,
      isIndicativeEstimate: deliveryWindow.isIndicativeEstimate,
      fallbackUsed: false,
      fallbackReason: null,
      destinationFormattedAddress: destCoords.formattedAddress,
      geocodeCacheHit: destCoords.cacheHit,
      eligibleWarehouseCount: eligibleWarehouses.length
    };
  } catch (gErr) {
    // Invalid destination address or explicit non-drivable route should inform the customer cleanly when requested
    if (strictAddressErrors && (gErr.code === 'INVALID_ADDRESS' || gErr.code === 'NO_ROUTE_FOUND')) {
      const err = new Error(gErr.message);
      err.status = 400;
      throw err;
    }

    // Transient API errors (quota exceeded, timeout, network unavailable): graceful free Haversine fallback
    return buildFreeDeliveryEstimate({
      eligibleWarehouses,
      shippingAddress,
      fallbackReason: gErr.message || 'Google Maps API temporarily unavailable; using free city-level estimate.'
    });
  }
}

module.exports = {
  estimateDelivery,
  calculateDeliveryWindow,
  calculateFreeDistanceDeliveryWindow,
  calculateHaversineDistanceKm,
  checkPinServiceability,
  addBusinessDays
};
