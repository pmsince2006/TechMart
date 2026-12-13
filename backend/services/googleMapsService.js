/**
 * TechMart — Google Maps Platform Service (Geocoding API + Routes API Compute Route Matrix)
 * Demonstrates: External REST Integration, Timeout Protection, MongoDB Caching,
 * Quota/Error Handling, and Strict API Key Isolation (never exposes GOOGLE_MAPS_API_KEY).
 */

const config = require('../config/environment');
const GeocodeCache = require('../models/GeocodeCache');

// Optional mock transport for isolated automated tests (TEST_MODE=true)
let testFetchOverride = null;

function setTestGoogleMapsFetch(mockFetch) {
  if (process.env.TEST_MODE === 'true') {
    testFetchOverride = mockFetch;
  }
}

async function performFetch(url, options = {}) {
  const fn = (process.env.TEST_MODE === 'true' && testFetchOverride) ? testFetchOverride : fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.googleMaps.timeoutMs);

  try {
    const response = await fn(url, {
      ...options,
      signal: controller.signal
    });
    return response;
  } catch (err) {
    if (err.name === 'AbortError') {
      const timeoutErr = new Error('Google Maps API request timed out.');
      timeoutErr.code = 'GOOGLE_MAPS_TIMEOUT';
      throw timeoutErr;
    }
    const netErr = new Error(err.message || 'Unable to reach Google Maps API.');
    netErr.code = err.code || 'GOOGLE_MAPS_UNAVAILABLE';
    throw netErr;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Builds deterministic normalized key for GeocodeCache lookup
 */
function buildGeocodeCacheKey(address) {
  const parts = [
    (address.addressLine1 || '').toLowerCase().trim(),
    (address.city || '').toLowerCase().trim(),
    (address.state || '').toLowerCase().trim(),
    (address.postalCode || '').replace(/\s+/g, '').toLowerCase().trim(),
    (address.country || 'India').toLowerCase().trim()
  ];
  return parts.join('|');
}

/**
 * Parses Google Routes API duration strings (e.g. "54321s") into integer seconds
 */
function parseDurationSeconds(durationStr) {
  if (typeof durationStr === 'number') return durationStr;
  if (typeof durationStr !== 'string') return null;
  const match = durationStr.match(/^(\d+(?:\.\d+)?)s$/);
  if (!match) return null;
  return Math.round(Number(match[1]));
}

/**
 * Geocodes a destination address using Google Geocoding API with MongoDB cache.
 */
async function geocodeAddress(address) {
  const apiKey = config.googleMaps.apiKey;
  if (!apiKey) {
    const err = new Error('Google Maps API key is not configured.');
    err.code = 'GOOGLE_MAPS_NOT_CONFIGURED';
    throw err;
  }

  const cacheKey = buildGeocodeCacheKey(address);
  const cached = await GeocodeCache.findOne({ cacheKey, expiresAt: { $gt: new Date() } });
  if (cached) {
    return {
      latitude: cached.latitude,
      longitude: cached.longitude,
      formattedAddress: cached.formattedAddress,
      cacheHit: true
    };
  }

  const addressQuery = [
    address.addressLine1,
    address.addressLine2,
    address.city,
    address.state,
    address.postalCode,
    address.country || 'India'
  ].filter(Boolean).join(', ');

  const params = new URLSearchParams({
    address: addressQuery,
    key: apiKey
  });
  if ((address.country || 'India').toLowerCase() === 'india' && address.postalCode) {
    params.set('components', `country:IN|postal_code:${address.postalCode.replace(/\s+/g, '')}`);
  }

  const url = `https://maps.googleapis.com/maps/api/geocode/json?${params.toString()}`;
  const response = await performFetch(url, { method: 'GET' });

  if (!response.ok) {
    const err = new Error(`Google Geocoding API HTTP error (${response.status}).`);
    err.code = response.status === 429 ? 'GOOGLE_MAPS_QUOTA_EXCEEDED' : 'GOOGLE_MAPS_UNAVAILABLE';
    throw err;
  }

  const data = await response.json();

  if (data.status === 'ZERO_RESULTS') {
    const err = new Error('We could not locate the entered delivery address / PIN code. Please verify your address details.');
    err.code = 'INVALID_ADDRESS';
    err.status = 400;
    throw err;
  }

  if (data.status === 'OVER_DAILY_LIMIT' || data.status === 'OVER_QUERY_LIMIT') {
    const err = new Error('Google Geocoding API quota exceeded.');
    err.code = 'GOOGLE_MAPS_QUOTA_EXCEEDED';
    throw err;
  }

  if (data.status === 'REQUEST_DENIED' || data.status === 'INVALID_REQUEST') {
    const err = new Error(data.error_message || 'Google Geocoding API request denied or invalid.');
    err.code = 'GOOGLE_MAPS_UNAVAILABLE';
    throw err;
  }

  if (data.status !== 'OK' || !Array.isArray(data.results) || data.results.length === 0) {
    const err = new Error('Google Geocoding API did not return valid coordinates.');
    err.code = 'GOOGLE_MAPS_UNAVAILABLE';
    throw err;
  }

  const top = data.results[0];
  const loc = top.geometry?.location;
  if (!loc || typeof loc.lat !== 'number' || typeof loc.lng !== 'number') {
    const err = new Error('Invalid coordinates returned by Google Geocoding API.');
    err.code = 'GOOGLE_MAPS_UNAVAILABLE';
    throw err;
  }

  // Save to MongoDB GeocodeCache safely
  try {
    await GeocodeCache.findOneAndUpdate(
      { cacheKey },
      {
        $set: {
          cacheKey,
          formattedAddress: top.formatted_address || addressQuery,
          latitude: loc.lat,
          longitude: loc.lng,
          postalCode: address.postalCode || '',
          country: address.country || 'India',
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        }
      },
      { upsert: true }
    );
  } catch {}

  return {
    latitude: loc.lat,
    longitude: loc.lng,
    formattedAddress: top.formatted_address || addressQuery,
    cacheHit: false
  };
}

/**
 * Computes road distance & travel duration from multiple warehouse origins to one destination
 * using the current Google Routes API: Compute Route Matrix (distanceMatrix/v2:computeRouteMatrix).
 */
async function computeRouteMatrix({ origins, destination }) {
  const apiKey = config.googleMaps.apiKey;
  if (!apiKey) {
    const err = new Error('Google Maps API key is not configured.');
    err.code = 'GOOGLE_MAPS_NOT_CONFIGURED';
    throw err;
  }

  if (!Array.isArray(origins) || origins.length === 0) {
    return [];
  }

  const body = {
    origins: origins.map((wh) => ({
      waypoint: {
        location: {
          latLng: {
            latitude: wh.latitude,
            longitude: wh.longitude
          }
        }
      }
    })),
    destinations: [
      {
        waypoint: {
          location: {
            latLng: {
              latitude: destination.latitude,
              longitude: destination.longitude
            }
          }
        }
      }
    ],
    travelMode: 'DRIVE',
    routingPreference: 'TRAFFIC_UNAWARE'
  };

  const response = await performFetch('https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'originIndex,destinationIndex,status,condition,distanceMeters,duration'
    },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    const err = new Error(`Google Routes API HTTP error (${response.status}).`);
    err.code = (response.status === 429 || response.status === 403)
      ? 'GOOGLE_MAPS_QUOTA_EXCEEDED'
      : 'GOOGLE_MAPS_UNAVAILABLE';
    throw err;
  }

  const elements = await response.json();
  if (!Array.isArray(elements)) {
    const err = new Error('Unexpected response format from Google Routes API.');
    err.code = 'GOOGLE_MAPS_UNAVAILABLE';
    throw err;
  }

  return elements.map((el) => ({
    originIndex: el.originIndex,
    destinationIndex: el.destinationIndex,
    condition: el.condition || 'ROUTE_NOT_FOUND',
    distanceMeters: typeof el.distanceMeters === 'number' ? el.distanceMeters : null,
    durationSeconds: parseDurationSeconds(el.duration),
    status: el.status || {}
  }));
}

module.exports = {
  setTestGoogleMapsFetch,
  geocodeAddress,
  computeRouteMatrix,
  buildGeocodeCacheKey,
  parseDurationSeconds
};
