/**
 * TechMart — Safe Warehouse Inventory Migration / Backfill Utility
 * Allows populating verified initial warehouse stock per product from an explicit JSON configuration
 * without arbitrarily claiming unverified stock across all warehouses.
 *
 * Usage:
 *   node backend/scripts/seedWarehouseInventory.js --config path/to/stock.json --dry-run
 *   node backend/scripts/seedWarehouseInventory.js --config path/to/stock.json --execute
 *
 * Expected JSON format:
 * [
 *   {
 *     "productId": "prod-1",
 *     "warehouses": [
 *       { "warehouseId": "wh_delhi", "available": 10 },
 *       { "warehouseId": "wh_hyderabad", "available": 5 },
 *       { "warehouseId": "wh_kolkata", "available": 8 }
 *     ]
 *   }
 * ]
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { connectDB, disconnectDB } = require('../config/database');
const warehouseService = require('../services/warehouseService');
const Product = require('../models/Product');
const Warehouse = require('../models/Warehouse');

async function runInventoryBackfill({ configPath, execute = false }) {
  if (!configPath) {
    throw new Error('Please supply --config <path-to-inventory-json> containing verified warehouse stock allocations.');
  }

  const resolved = path.resolve(configPath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`Inventory config file not found: ${resolved}`);
  }

  const entries = JSON.parse(fs.readFileSync(resolved, 'utf8'));
  if (!Array.isArray(entries)) {
    throw new Error('Inventory config JSON must be an array of { productId, warehouses } objects.');
  }

  const warehouses = await Warehouse.find().select('warehouseId');
  const validWhIds = new Set(warehouses.map(w => w.warehouseId));

  let updated = 0;
  let skipped = 0;

  for (const item of entries) {
    if (!item.productId || !Array.isArray(item.warehouses)) {
      skipped++;
      continue;
    }

    const product = await Product.findOne({ customId: item.productId });
    if (!product) {
      console.warn(`[Skip] Product '${item.productId}' not found in MongoDB.`);
      skipped++;
      continue;
    }

    for (const wh of item.warehouses) {
      if (!validWhIds.has(wh.warehouseId)) {
        throw new Error(`Invalid warehouseId '${wh.warehouseId}' for product '${item.productId}'. Seed warehouses first.`);
      }
    }

    if (execute) {
      await warehouseService.updateProductWarehouseInventory(item.productId, item.warehouses);
    }
    updated++;
  }

  return { total: entries.length, updated, skipped, execute };
}

if (require.main === module) {
  const execute = process.argv.includes('--execute');
  const configIdx = process.argv.indexOf('--config');
  const configPath = configIdx !== -1 ? process.argv[configIdx + 1] : null;

  (async () => {
    await connectDB();
    const summary = await runInventoryBackfill({ configPath, execute });
    console.log('[Inventory Backfill Summary]', summary);
    await disconnectDB();
    process.exit(0);
  })().catch(async (err) => {
    console.error('[Inventory Backfill Error]', err.message);
    try { await disconnectDB(); } catch {}
    process.exit(1);
  });
}

module.exports = { runInventoryBackfill };
