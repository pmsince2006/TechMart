/**
 * TechMart — Configurable City-Level Coordinates for Free Haversine Distance Estimation
 * Note: These are city-level geographic centroids used strictly for approximate,
 * free educational delivery calculations when Google Maps live routing is unconfigured.
 * They are NOT verified warehouse street facility coordinates.
 */

const BASE_CITY_COORDINATES = {
  delhi: { city: 'Delhi', state: 'Delhi', lat: 28.6139, lng: 77.2090 },
  'new delhi': { city: 'Delhi', state: 'Delhi', lat: 28.6139, lng: 77.2090 },
  hyderabad: { city: 'Hyderabad', state: 'Telangana', lat: 17.3850, lng: 78.4867 },
  kolkata: { city: 'Kolkata', state: 'West Bengal', lat: 22.5726, lng: 88.3639 },
  mumbai: { city: 'Mumbai', state: 'Maharashtra', lat: 19.0760, lng: 72.8777 },
  bengaluru: { city: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lng: 77.5946 },
  bangalore: { city: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lng: 77.5946 },
  chennai: { city: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2707 },
  pune: { city: 'Pune', state: 'Maharashtra', lat: 18.5204, lng: 73.8567 },
  ahmedabad: { city: 'Ahmedabad', state: 'Gujarat', lat: 23.0225, lng: 72.5714 },
  jaipur: { city: 'Jaipur', state: 'Rajasthan', lat: 26.9124, lng: 75.7873 },
  lucknow: { city: 'Lucknow', state: 'Uttar Pradesh', lat: 26.8467, lng: 80.9462 },
  chandigarh: { city: 'Chandigarh', state: 'Chandigarh', lat: 30.7333, lng: 76.7794 },
  kochi: { city: 'Kochi', state: 'Kerala', lat: 9.9312, lng: 76.2673 },
  bhopal: { city: 'Bhopal', state: 'Madhya Pradesh', lat: 23.2599, lng: 77.4126 },
  indore: { city: 'Indore', state: 'Madhya Pradesh', lat: 22.7196, lng: 75.8577 },
  patna: { city: 'Patna', state: 'Bihar', lat: 25.5941, lng: 85.1376 },
  bhubaneswar: { city: 'Bhubaneswar', state: 'Odisha', lat: 20.2961, lng: 85.8245 },
  guwahati: { city: 'Guwahati', state: 'Assam', lat: 26.1445, lng: 91.7362 },
  nagpur: { city: 'Nagpur', state: 'Maharashtra', lat: 21.1458, lng: 79.0882 },
  surat: { city: 'Surat', state: 'Gujarat', lat: 21.1702, lng: 72.8311 },
  noida: { city: 'Noida', state: 'Uttar Pradesh', lat: 28.5355, lng: 77.3910 },
  gurgaon: { city: 'Gurugram', state: 'Haryana', lat: 28.4595, lng: 77.0266 },
  gurugram: { city: 'Gurugram', state: 'Haryana', lat: 28.4595, lng: 77.0266 }
};

function getCityCoordinatesMap() {
  const customRaw = process.env.DELIVERY_CITY_COORDS_JSON;
  if (!customRaw) return BASE_CITY_COORDINATES;
  try {
    const parsed = JSON.parse(customRaw);
    if (parsed && typeof parsed === 'object') {
      const merged = { ...BASE_CITY_COORDINATES };
      for (const [k, v] of Object.entries(parsed)) {
        if (v && typeof v.lat === 'number' && typeof v.lng === 'number') {
          merged[String(k).toLowerCase().trim()] = {
            city: v.city || k,
            state: v.state || '',
            lat: v.lat,
            lng: v.lng
          };
        }
      }
      return merged;
    }
  } catch {}
  return BASE_CITY_COORDINATES;
}

function normalizeCityKey(cityName) {
  if (!cityName || typeof cityName !== 'string') return '';
  return cityName.toLowerCase().replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function lookupCityCoordinates(cityName) {
  const key = normalizeCityKey(cityName);
  if (!key) return null;
  const table = getCityCoordinatesMap();
  return table[key] || null;
}

function getSupportedCityNames() {
  const seen = new Set();
  const names = [];
  for (const entry of Object.values(getCityCoordinatesMap())) {
    if (entry.city && !seen.has(entry.city)) {
      seen.add(entry.city);
      names.push(entry.city);
    }
  }
  return names.sort();
}

module.exports = {
  lookupCityCoordinates,
  normalizeCityKey,
  getSupportedCityNames
};
