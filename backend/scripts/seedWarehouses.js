/**
 * TechMart — Safe Idempotent Initial Warehouse Seeding Script
 * Creates the three regional warehouse placeholders: Delhi, Hyderabad, and Kolkata.
 * Uses configurable environment placeholders (never invents verified coordinates or street addresses).
 *
 * Usage:
 *   node backend/scripts/seedWarehouses.js --dry-run
 *   node backend/scripts/seedWarehouses.js --execute
 */

require('dotenv').config();
const { connectDB, disconnectDB } = require('../config/database');
const Warehouse = require('../models/Warehouse');

function parseOptionalNumber(val) {
  if (val === undefined || val === null || String(val).trim() === '') return null;
  const num = Number(val);
  return isNaN(num) ? null : num;
}

function getInitialWarehousesConfig() {
  return [
    {
      warehouseId: 'wh_delhi',
      warehouseName: 'TechMart Delhi Fulfillment Hub',
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      fullAddress: process.env.WAREHOUSE_DELHI_ADDRESS || 'Placeholder — Configure verified Delhi warehouse street address',
      postalCode: process.env.WAREHOUSE_DELHI_PIN || null,
      latitude: parseOptionalNumber(process.env.WAREHOUSE_DELHI_LAT),
      longitude: parseOptionalNumber(process.env.WAREHOUSE_DELHI_LNG),
      isActive: true,
      processingTimeHours: parseOptionalNumber(process.env.WAREHOUSE_DELHI_PROCESSING_HOURS) ?? 24
    },
    {
      warehouseId: 'wh_hyderabad',
      warehouseName: 'TechMart Hyderabad Fulfillment Hub',
      city: 'Hyderabad',
      state: 'Telangana',
      country: 'India',
      fullAddress: process.env.WAREHOUSE_HYDERABAD_ADDRESS || 'Placeholder — Configure verified Hyderabad warehouse street address',
      postalCode: process.env.WAREHOUSE_HYDERABAD_PIN || null,
      latitude: parseOptionalNumber(process.env.WAREHOUSE_HYDERABAD_LAT),
      longitude: parseOptionalNumber(process.env.WAREHOUSE_HYDERABAD_LNG),
      isActive: true,
      processingTimeHours: parseOptionalNumber(process.env.WAREHOUSE_HYDERABAD_PROCESSING_HOURS) ?? 24
    },
    {
      warehouseId: 'wh_kolkata',
      warehouseName: 'TechMart Kolkata Fulfillment Hub',
      city: 'Kolkata',
      state: 'West Bengal',
      country: 'India',
      fullAddress: process.env.WAREHOUSE_KOLKATA_ADDRESS || 'Placeholder — Configure verified Kolkata warehouse street address',
      postalCode: process.env.WAREHOUSE_KOLKATA_PIN || null,
      latitude: parseOptionalNumber(process.env.WAREHOUSE_KOLKATA_LAT),
      longitude: parseOptionalNumber(process.env.WAREHOUSE_KOLKATA_LNG),
      isActive: true,
      processingTimeHours: parseOptionalNumber(process.env.WAREHOUSE_KOLKATA_PROCESSING_HOURS) ?? 24
    }
  ];
}

/**
 * Idempotently seeds warehouses without duplicating records or overwriting verified edits
 */
async function seedWarehouses({ overwrite = false } = {}) {
  const specs = getInitialWarehousesConfig();
  const results = [];

  for (const wh of specs) {
    if (overwrite) {
      const doc = await Warehouse.findOneAndUpdate(
        { warehouseId: wh.warehouseId },
        { $set: wh },
        { upsert: true, new: true, runValidators: true }
      );
      results.push(doc.toJSON());
    } else {
      const doc = await Warehouse.findOneAndUpdate(
        { warehouseId: wh.warehouseId },
        { $setOnInsert: wh },
        { upsert: true, new: true, runValidators: true }
      );
      results.push(doc.toJSON());
    }
  }

  return results;
}

if (require.main === module) {
  const isExecute = process.argv.includes('--execute');
  (async () => {
    console.log(`\n[Warehouse Seed] Mode: ${isExecute ? 'EXECUTE' : 'DRY-RUN'}`);
    if (!isExecute) {
      console.log('Previewing 3 initial warehouses (no DB writes):');
      console.log(JSON.stringify(getInitialWarehousesConfig(), null, 2));
      process.exit(0);
    }

    await connectDB();
    const seeded = await seedWarehouses({ overwrite: false });
    console.log(`Seeded/verified ${seeded.length} warehouses:`, seeded.map(w => `${w.warehouseId} (${w.city})`).join(', '));
    await disconnectDB();
    process.exit(0);
  })().catch(async (err) => {
    console.error('[Warehouse Seed Error]', err.message);
    try { await disconnectDB(); } catch {}
    process.exit(1);
  });
}

module.exports = {
  getInitialWarehousesConfig,
  seedWarehouses
};
