/**
 * TechMart — Multi-Warehouse & Inventory Reservation Service
 * Demonstrates: Multi-Warehouse Fulfillment, MongoDB Transactions,
 * Atomic Conditional Updates (overselling protection), and Expirable Reservations.
 */

const mongoose = require('mongoose');
const Warehouse = require('../models/Warehouse');
const Product = require('../models/Product');
const Order = require('../models/Order');
const InventoryReservation = require('../models/InventoryReservation');

const DEFAULT_RESERVATION_TTL_MINUTES = 15;

/**
 * Normalizes and validates warehouse update fields
 */
function validateWarehousePayload(data, isPartial = true) {
  const errors = [];
  if (!data || typeof data !== 'object') {
    return { isValid: false, errors: ['Warehouse payload must be an object.'] };
  }

  if (!isPartial || data.warehouseName !== undefined) {
    if (typeof data.warehouseName !== 'string' || data.warehouseName.trim().length < 2) {
      errors.push('Warehouse name must be at least 2 characters.');
    }
  }

  if (data.latitude !== undefined && data.latitude !== null && data.latitude !== '') {
    const lat = Number(data.latitude);
    if (isNaN(lat) || lat < -90 || lat > 90) {
      errors.push('Latitude must be a valid number between -90 and 90.');
    }
  }

  if (data.longitude !== undefined && data.longitude !== null && data.longitude !== '') {
    const lng = Number(data.longitude);
    if (isNaN(lng) || lng < -180 || lng > 180) {
      errors.push('Longitude must be a valid number between -180 and 180.');
    }
  }

  if (data.processingTimeHours !== undefined) {
    const pth = Number(data.processingTimeHours);
    if (isNaN(pth) || pth < 0 || pth > 720) {
      errors.push('Processing time hours must be between 0 and 720.');
    }
  }

  return { isValid: errors.length === 0, errors };
}

/**
 * Lists warehouses
 */
async function getAllWarehouses({ activeOnly = false } = {}) {
  const filter = activeOnly ? { isActive: true } : {};
  const warehouses = await Warehouse.find(filter).sort({ warehouseId: 1 });
  return warehouses.map(w => w.toJSON());
}

/**
 * Retrieves single warehouse with its stocked products
 */
async function getWarehouseDetails(warehouseId) {
  if (!warehouseId) return null;
  const warehouse = await Warehouse.findOne({ warehouseId: String(warehouseId).trim() });
  if (!warehouse) return null;

  const products = await Product.find({ 'warehouseInventory.warehouseId': warehouse.warehouseId })
    .sort({ customId: 1 });

  const inventory = products.map(p => {
    const entry = p.warehouseInventory.find(w => w.warehouseId === warehouse.warehouseId);
    return {
      productId: p.customId,
      name: p.name,
      category: p.category,
      price: p.price,
      available: entry ? entry.available : 0,
      reserved: entry ? entry.reserved : 0
    };
  });

  return {
    warehouse: warehouse.toJSON(),
    inventoryCount: inventory.length,
    inventory
  };
}

/**
 * Creates a new regional fulfillment warehouse
 */
async function createWarehouse(data) {
  const validation = validateWarehousePayload(data, false);
  if (!validation.isValid) {
    const err = new Error(validation.errors[0]);
    err.status = 400;
    throw err;
  }

  if (!data.city || typeof data.city !== 'string' || data.city.trim().length < 2) {
    const err = new Error('City is required (at least 2 characters).');
    err.status = 400;
    throw err;
  }
  if (!data.state || typeof data.state !== 'string' || data.state.trim().length < 2) {
    const err = new Error('State is required (at least 2 characters).');
    err.status = 400;
    throw err;
  }

  const rawId = data.warehouseId && typeof data.warehouseId === 'string' && data.warehouseId.trim()
    ? data.warehouseId.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_')
    : `wh_${data.city.trim().toLowerCase().replace(/[^a-z0-9]/g, '_')}_${Date.now().toString(36).slice(-4)}`;

  const existing = await Warehouse.findOne({ warehouseId: rawId });
  if (existing) {
    const err = new Error(`Warehouse with ID '${rawId}' already exists.`);
    err.status = 409;
    throw err;
  }

  const created = await Warehouse.create({
    warehouseId: rawId,
    warehouseName: data.warehouseName.trim(),
    city: data.city.trim(),
    state: data.state.trim(),
    country: (data.country || 'India').trim(),
    fullAddress: (data.fullAddress && data.fullAddress.trim()) || `Address Pending Configuration — ${data.city.trim()} Hub`,
    postalCode: data.postalCode ? String(data.postalCode).trim() : null,
    latitude: (data.latitude === null || data.latitude === '' || data.latitude === undefined) ? null : Number(data.latitude),
    longitude: (data.longitude === null || data.longitude === '' || data.longitude === undefined) ? null : Number(data.longitude),
    isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
    processingTimeHours: data.processingTimeHours !== undefined && data.processingTimeHours !== '' ? Number(data.processingTimeHours) : 24
  });

  return created.toJSON();
}

/**
 * Safely deletes a warehouse ONLY if no orders, reservations, or active/non-zero stock depend on it.
 * Otherwise rejects with 409 Conflict and recommends deactivation.
 */
async function deleteWarehouse(warehouseId) {
  const cleanId = String(warehouseId || '').trim();
  const warehouse = await Warehouse.findOne({ warehouseId: cleanId });
  if (!warehouse) {
    const err = new Error(`Warehouse '${warehouseId}' not found.`);
    err.status = 404;
    throw err;
  }

  const [hasOrders, hasReservations, hasStockedProducts] = await Promise.all([
    Order.exists({ 'warehouseAllocation.warehouseId': cleanId }),
    InventoryReservation.exists({ warehouseId: cleanId, status: { $in: ['active', 'committed'] } }),
    Product.exists({
      warehouseInventory: {
        $elemMatch: {
          warehouseId: cleanId,
          $or: [{ available: { $gt: 0 } }, { reserved: { $gt: 0 } }]
        }
      }
    })
  ]);

  if (hasOrders || hasReservations || hasStockedProducts) {
    const err = new Error(
      `Cannot permanently delete warehouse '${warehouse.warehouseName}' because it is referenced by existing orders, inventory reservations, or active stock. Deactivate the warehouse instead.`
    );
    err.status = 409;
    throw err;
  }

  // Strip any zero-quantity placeholder entries for this warehouse before deletion
  await Product.updateMany(
    { 'warehouseInventory.warehouseId': cleanId },
    { $pull: { warehouseInventory: { warehouseId: cleanId } } }
  );

  await Warehouse.findOneAndDelete({ warehouseId: cleanId });
  return warehouse.toJSON();
}

/**
 * Updates warehouse metadata, coordinates, processing time, and status
 */
async function updateWarehouse(warehouseId, updateData) {
  const validation = validateWarehousePayload(updateData, true);
  if (!validation.isValid) {
    const err = new Error(validation.errors[0]);
    err.status = 400;
    throw err;
  }

  const warehouse = await Warehouse.findOne({ warehouseId: String(warehouseId).trim() });
  if (!warehouse) {
    const err = new Error(`Warehouse '${warehouseId}' not found.`);
    err.status = 404;
    throw err;
  }

  if (updateData.warehouseName !== undefined) warehouse.warehouseName = updateData.warehouseName.trim();
  if (updateData.city !== undefined) warehouse.city = updateData.city.trim();
  if (updateData.state !== undefined) warehouse.state = updateData.state.trim();
  if (updateData.country !== undefined) warehouse.country = updateData.country.trim();
  if (updateData.fullAddress !== undefined) warehouse.fullAddress = updateData.fullAddress.trim();
  if (updateData.postalCode !== undefined) {
    warehouse.postalCode = updateData.postalCode ? String(updateData.postalCode).trim() : null;
  }
  if (updateData.latitude !== undefined) {
    warehouse.latitude = (updateData.latitude === null || updateData.latitude === '') ? null : Number(updateData.latitude);
  }
  if (updateData.longitude !== undefined) {
    warehouse.longitude = (updateData.longitude === null || updateData.longitude === '') ? null : Number(updateData.longitude);
  }
  if (updateData.isActive !== undefined) {
    warehouse.isActive = Boolean(updateData.isActive);
  }
  if (updateData.processingTimeHours !== undefined) {
    warehouse.processingTimeHours = Number(updateData.processingTimeHours);
  }

  await warehouse.save();
  return warehouse.toJSON();
}

/**
 * Toggles warehouse active/inactive flag
 */
async function setWarehouseStatus(warehouseId, isActive) {
  return updateWarehouse(warehouseId, { isActive: Boolean(isActive) });
}

/**
 * Returns full inventory breakdown across warehouses + low stock / out-of-stock summaries
 */
async function getInventoryOverview({ lowStockThreshold = 5 } = {}) {
  await releaseExpiredReservations();

  const [warehouses, products] = await Promise.all([
    Warehouse.find().sort({ warehouseId: 1 }),
    Product.find().sort({ catalogType: 1, customId: 1 })
  ]);

  const threshold = Math.max(0, parseInt(lowStockThreshold, 10) || 5);
  const lowStockProducts = [];
  const outOfStockProducts = [];
  const unconfiguredProducts = [];

  const formattedProducts = products.map((p) => {
    const json = p.toJSON();
    const inv = Array.isArray(p.warehouseInventory) ? p.warehouseInventory : [];

    if (inv.length === 0) {
      unconfiguredProducts.push({
        id: json.id,
        name: json.name,
        category: json.category,
        inStock: json.inStock
      });
    } else {
      const totalAvailable = inv.reduce((sum, w) => sum + (Number(w.available) || 0), 0);
      const totalReserved = inv.reduce((sum, w) => sum + (Number(w.reserved) || 0), 0);

      if (totalAvailable === 0) {
        outOfStockProducts.push({
          id: json.id,
          name: json.name,
          category: json.category,
          totalAvailable,
          totalReserved
        });
      } else if (totalAvailable <= threshold) {
        lowStockProducts.push({
          id: json.id,
          name: json.name,
          category: json.category,
          totalAvailable,
          totalReserved
        });
      }
    }

    return json;
  });

  return {
    warehouses: warehouses.map(w => w.toJSON()),
    products: formattedProducts,
    lowStockThreshold: threshold,
    lowStockProducts,
    outOfStockProducts,
    unconfiguredProducts
  };
}

/**
 * Updates per-warehouse available stock for a product atomically.
 * Never overwrites active reserved units held by concurrent checkouts.
 */
async function updateProductWarehouseInventory(productId, entries) {
  if (!productId || !Array.isArray(entries)) {
    const err = new Error('Product ID and warehouse inventory array are required.');
    err.status = 400;
    throw err;
  }

  const cleanProdId = String(productId).trim();
  const productExists = await Product.exists({ customId: cleanProdId });
  if (!productExists) {
    const err = new Error(`Product '${productId}' not found.`);
    err.status = 404;
    throw err;
  }

  const validWarehouses = await Warehouse.find().select('warehouseId');
  const validWhSet = new Set(validWarehouses.map(w => w.warehouseId));

  const normalizedEntries = [];
  const seenWarehouses = new Set();

  for (const entry of entries) {
    if (!entry || typeof entry.warehouseId !== 'string' || !entry.warehouseId.trim()) {
      const err = new Error('Each inventory entry must specify a valid warehouseId.');
      err.status = 400;
      throw err;
    }

    const whId = entry.warehouseId.trim();
    if (!validWhSet.has(whId)) {
      const err = new Error(`Unknown warehouseId '${whId}'.`);
      err.status = 400;
      throw err;
    }
    if (seenWarehouses.has(whId)) {
      const err = new Error(`Duplicate warehouseId '${whId}' in inventory update.`);
      err.status = 400;
      throw err;
    }
    seenWarehouses.add(whId);

    const available = parseInt(entry.available, 10);
    if (isNaN(available) || available < 0) {
      const err = new Error(`Available stock for warehouse '${whId}' must be a non-negative integer.`);
      err.status = 400;
      throw err;
    }

    normalizedEntries.push({ warehouseId: whId, available });
  }

  return runWithOptionalTransaction(async (session) => {
    const seenList = Array.from(seenWarehouses);

    // 1. Remove omitted warehouse entries ONLY when they have zero active reservations
    if (seenList.length === 0) {
      await Product.updateOne(
        { customId: cleanProdId },
        { $pull: { warehouseInventory: { reserved: { $lte: 0 } } } },
        { session }
      );
      await Product.updateOne(
        { customId: cleanProdId },
        { $set: { 'warehouseInventory.$[elem].available': 0 } },
        { arrayFilters: [{ 'elem.reserved': { $gt: 0 } }], session }
      );
    } else {
      await Product.updateOne(
        { customId: cleanProdId },
        { $pull: { warehouseInventory: { warehouseId: { $nin: seenList }, reserved: { $lte: 0 } } } },
        { session }
      );
      await Product.updateOne(
        { customId: cleanProdId },
        { $set: { 'warehouseInventory.$[elem].available': 0 } },
        { arrayFilters: [{ 'elem.warehouseId': { $nin: seenList }, 'elem.reserved': { $gt: 0 } }], session }
      );
    }

    // 2. Atomically set 'available' for each specified hub without touching 'reserved'
    for (const item of normalizedEntries) {
      const updatedExisting = await Product.updateOne(
        { customId: cleanProdId, 'warehouseInventory.warehouseId': item.warehouseId },
        { $set: { 'warehouseInventory.$.available': item.available } },
        { session }
      );

      if (updatedExisting.matchedCount === 0) {
        await Product.updateOne(
          { customId: cleanProdId, 'warehouseInventory.warehouseId': { $ne: item.warehouseId } },
          { $push: { warehouseInventory: { warehouseId: item.warehouseId, available: item.available, reserved: 0 } } },
          { session }
        );
      }
    }

    // 3. Re-read fresh document and keep derived inStock consistent
    const fresh = await Product.findOne({ customId: cleanProdId }).session(session);
    if (!fresh) {
      const err = new Error(`Product '${productId}' not found.`);
      err.status = 404;
      throw err;
    }

    if (fresh.isArchived) {
      fresh.inStock = false;
    } else if (Array.isArray(fresh.warehouseInventory) && fresh.warehouseInventory.length > 0) {
      fresh.inStock = fresh.warehouseInventory.some(e => Number(e.available) > 0);
    }
    await fresh.save({ session });

    return fresh.toJSON();
  });
}

/**
 * Finds all active warehouses capable of fulfilling ALL requested items simultaneously (single-warehouse rule)
 */
async function findEligibleWarehousesForItems(items) {
  await releaseExpiredReservations();

  const activeWarehouses = await Warehouse.find({ isActive: true }).sort({ warehouseId: 1 });
  if (activeWarehouses.length === 0) {
    return [];
  }

  // Aggregate total required quantity per productId (handles multi-size apparel lines for the same product)
  const requiredByProduct = new Map();
  for (const item of items) {
    const pid = item.productId || item.id;
    const qty = Math.max(1, parseInt(item.quantity, 10) || 1);
    requiredByProduct.set(pid, (requiredByProduct.get(pid) || 0) + qty);
  }

  const productIds = Array.from(requiredByProduct.keys());
  const products = await Product.find({ customId: { $in: productIds } });
  const productMap = new Map(products.map(p => [p.customId, p]));

  const eligible = [];

  for (const wh of activeWarehouses) {
    let canFulfillAll = true;

    for (const [pid, totalQty] of requiredByProduct.entries()) {
      const prod = productMap.get(pid);

      if (!prod || prod.isArchived || prod.inStock === false) {
        canFulfillAll = false;
        break;
      }

      if (Array.isArray(prod.warehouseInventory) && prod.warehouseInventory.length > 0) {
        const whEntry = prod.warehouseInventory.find(w => w.warehouseId === wh.warehouseId);
        if (!whEntry || Number(whEntry.available) < totalQty) {
          canFulfillAll = false;
          break;
        }
      }
    }

    if (canFulfillAll) {
      eligible.push(wh.toJSON());
    }
  }

  return eligible;
}

/**
 * Helper to execute an inventory operation inside a MongoDB transaction when supported,
 * with safe automatic fallback and compensating rollback if transactions are unsupported.
 */
async function runWithOptionalTransaction(fn) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } catch (err) {
    // Fallback only if server topology explicitly reports transactions are not supported
    if (err && (err.code === 20 || (err.message && err.message.includes('Transaction numbers are only allowed')))) {
      return fn(null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
}

/**
 * Atomically reserves (or immediately commits for COD) inventory for all items from ONE warehouse.
 */
async function reserveInventoryForOrder({
  orderId,
  userId,
  warehouseId,
  items,
  commitImmediately = false,
  ttlMinutes = DEFAULT_RESERVATION_TTL_MINUTES
}) {
  if (!orderId || !userId || !warehouseId || !Array.isArray(items) || items.length === 0) {
    const err = new Error('Missing reservation parameters.');
    err.status = 400;
    throw err;
  }

  // Prevent duplicate active reservation for the same order
  const existing = await InventoryReservation.findOne({ orderId, status: { $in: ['active', 'committed'] } });
  if (existing) {
    return existing.toJSON();
  }

  const warehouse = await Warehouse.findOne({ warehouseId, isActive: true });
  if (!warehouse) {
    const err = new Error(`Warehouse '${warehouseId}' is inactive or does not exist.`);
    err.status = 400;
    throw err;
  }

  const reservationId = 'res_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 7);
  const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);

  const created = await runWithOptionalTransaction(async (session) => {
    const decrementedProducts = [];

    // Aggregate quantities per productId so multi-size rows deduct atomically together
    const qtyByProduct = new Map();
    for (const item of items) {
      const pid = item.productId || item.id;
      const qty = Math.max(1, parseInt(item.quantity, 10) || 1);
      qtyByProduct.set(pid, (qtyByProduct.get(pid) || 0) + qty);
    }

    for (const [pid, qty] of qtyByProduct.entries()) {
      // Check whether this product tracks warehouseInventory
      const prodDoc = await Product.findOne({ customId: pid }).session(session);
      if (!prodDoc || prodDoc.isArchived) {
        const err = new Error(`Product '${pid}' not found.`);
        err.status = 404;
        throw err;
      }

      if (Array.isArray(prodDoc.warehouseInventory) && prodDoc.warehouseInventory.length > 0) {
        const incOps = commitImmediately
          ? { 'warehouseInventory.$.available': -qty }
          : { 'warehouseInventory.$.available': -qty, 'warehouseInventory.$.reserved': qty };

        const updatedProd = await Product.findOneAndUpdate(
          {
            customId: pid,
            warehouseInventory: {
              $elemMatch: {
                warehouseId,
                available: { $gte: qty }
              }
            }
          },
          { $inc: incOps },
          { new: true, session }
        );

        if (!updatedProd) {
          // If no transaction session was active, roll back any previously updated items in this loop
          if (!session && decrementedProducts.length > 0) {
            for (const prev of decrementedProducts) {
              const rollbackInc = commitImmediately
                ? { 'warehouseInventory.$.available': prev.qty }
                : { 'warehouseInventory.$.available': prev.qty, 'warehouseInventory.$.reserved': -prev.qty };
              const restored = await Product.findOneAndUpdate(
                { customId: prev.pid, 'warehouseInventory.warehouseId': warehouseId },
                { $inc: rollbackInc },
                { new: true }
              );
              if (restored) {
                const hasStock = restored.warehouseInventory.some(w => Number(w.available) > 0);
                if (restored.inStock !== hasStock) {
                  restored.inStock = hasStock;
                  await restored.save();
                }
              }
            }
          }
          const err = new Error(`Insufficient stock for '${prodDoc.name}' at warehouse '${warehouse.city}'.`);
          err.status = 409;
          throw err;
        }

        // Keep derived inStock consistent
        const hasAnyStock = updatedProd.warehouseInventory.some(w => Number(w.available) > 0);
        if (updatedProd.inStock !== hasAnyStock) {
          updatedProd.inStock = hasAnyStock;
          await updatedProd.save({ session });
        }

        decrementedProducts.push({ pid, qty });
      }
    }

    const reservationPayload = {
      reservationId,
      orderId,
      userId,
      warehouseId,
      items: items.map(i => ({
        productId: i.productId || i.id,
        quantity: Math.max(1, parseInt(i.quantity, 10) || 1),
        size: i.size || null
      })),
      status: commitImmediately ? 'committed' : 'active',
      expiresAt,
      committedAt: commitImmediately ? new Date() : null
    };

    const [resDoc] = await InventoryReservation.create([reservationPayload], { session });
    return resDoc;
  });

  return created.toJSON();
}

/**
 * Commits an active reservation when Razorpay payment succeeds.
 * Guarantees idempotency: never decrements stock twice!
 */
async function commitReservation(reservationId) {
  if (!reservationId) return null;

  return runWithOptionalTransaction(async (session) => {
    const existing = await InventoryReservation.findOne({ reservationId }).session(session);
    if (!existing) return null;

    if (existing.status === 'committed') {
      return existing.toJSON(); // Already committed idempotently
    }

    if (existing.status === 'active') {
      const transitioned = await InventoryReservation.findOneAndUpdate(
        { reservationId, status: 'active' },
        { $set: { status: 'committed', committedAt: new Date() } },
        { new: true, session }
      );

      if (!transitioned) {
        const latest = await InventoryReservation.findOne({ reservationId }).session(session);
        return latest ? latest.toJSON() : null;
      }

      // Convert reserved units to committed (decrement reserved; available was already decremented)
      for (const item of transitioned.items) {
        const prod = await Product.findOne({ customId: item.productId }).session(session);
        if (prod && Array.isArray(prod.warehouseInventory) && prod.warehouseInventory.length > 0) {
          await Product.findOneAndUpdate(
            {
              customId: item.productId,
              warehouseInventory: {
                $elemMatch: {
                  warehouseId: transitioned.warehouseId,
                  reserved: { $gte: item.quantity }
                }
              }
            },
            { $inc: { 'warehouseInventory.$.reserved': -item.quantity } },
            { session }
          );
        }
      }

      return transitioned.toJSON();
    }

    // If reservation was expired/released before late webhook capture: re-acquire stock first before committing
    if (existing.status === 'expired' || existing.status === 'released') {
      const decremented = [];
      for (const item of existing.items) {
        const prod = await Product.findOne({ customId: item.productId }).session(session);
        if (prod && Array.isArray(prod.warehouseInventory) && prod.warehouseInventory.length > 0) {
          const updatedProd = await Product.findOneAndUpdate(
            {
              customId: item.productId,
              warehouseInventory: {
                $elemMatch: {
                  warehouseId: existing.warehouseId,
                  available: { $gte: item.quantity }
                }
              }
            },
            { $inc: { 'warehouseInventory.$.available': -item.quantity } },
            { new: true, session }
          );
          if (!updatedProd) {
            if (!session && decremented.length > 0) {
              for (const prev of decremented) {
                const restored = await Product.findOneAndUpdate(
                  { customId: prev.productId, 'warehouseInventory.warehouseId': existing.warehouseId },
                  { $inc: { 'warehouseInventory.$.available': prev.quantity } },
                  { new: true }
                );
                if (restored) {
                  const hasStock = restored.warehouseInventory.some(w => Number(w.available) > 0);
                  if (restored.inStock !== hasStock) {
                    restored.inStock = hasStock;
                    await restored.save();
                  }
                }
              }
            }
            const err = new Error(`Stock no longer available to commit expired reservation '${reservationId}'.`);
            err.status = 409;
            throw err;
          }
          decremented.push({ productId: item.productId, quantity: item.quantity });
          const hasAnyStock = updatedProd.warehouseInventory.some(w => Number(w.available) > 0);
          if (updatedProd.inStock !== hasAnyStock) {
            updatedProd.inStock = hasAnyStock;
            await updatedProd.save({ session });
          }
        }
      }

      const transitioned = await InventoryReservation.findOneAndUpdate(
        { reservationId, status: { $in: ['expired', 'released'] } },
        { $set: { status: 'committed', committedAt: new Date(), releaseReason: null } },
        { new: true, session }
      );
      if (!transitioned) {
        if (!session && decremented.length > 0) {
          for (const prev of decremented) {
            await Product.findOneAndUpdate(
              { customId: prev.productId, 'warehouseInventory.warehouseId': existing.warehouseId },
              { $inc: { 'warehouseInventory.$.available': prev.quantity } }
            );
          }
        }
        const latest = await InventoryReservation.findOne({ reservationId }).session(session);
        return latest ? latest.toJSON() : null;
      }
      return transitioned.toJSON();
    }

    return existing.toJSON();
  });
}

/**
 * Releases an active reservation on payment failure or expiration, returning units to available stock
 */
async function releaseReservation(reservationId, reason = 'released') {
  if (!reservationId) return null;

  return runWithOptionalTransaction(async (session) => {
    const targetStatus = reason === 'expired' ? 'expired' : 'released';
    const transitioned = await InventoryReservation.findOneAndUpdate(
      { reservationId, status: 'active' },
      {
        $set: {
          status: targetStatus,
          releasedAt: new Date(),
          releaseReason: reason
        }
      },
      { new: true, session }
    );

    if (!transitioned) {
      return null; // Already released, expired, or committed
    }

    for (const item of transitioned.items) {
      const prod = await Product.findOne({ customId: item.productId }).session(session);
      if (prod && Array.isArray(prod.warehouseInventory) && prod.warehouseInventory.length > 0) {
        const updatedProd = await Product.findOneAndUpdate(
          {
            customId: item.productId,
            warehouseInventory: {
              $elemMatch: {
                warehouseId: transitioned.warehouseId,
                reserved: { $gte: item.quantity }
              }
            }
          },
          {
            $inc: {
              'warehouseInventory.$.available': item.quantity,
              'warehouseInventory.$.reserved': -item.quantity
            }
          },
          { new: true, session }
        );
        if (updatedProd) {
          const hasAnyStock = updatedProd.warehouseInventory.some(w => Number(w.available) > 0);
          if (updatedProd.inStock !== hasAnyStock) {
            updatedProd.inStock = hasAnyStock;
            await updatedProd.save({ session });
          }
        }
      }
    }

    return transitioned.toJSON();
  });
}

/**
 * Releases all expired active reservations cleanly
 */
async function releaseExpiredReservations() {
  const now = new Date();
  const expiredList = await InventoryReservation.find({
    status: 'active',
    expiresAt: { $lte: now }
  }).select('reservationId');

  let releasedCount = 0;
  for (const res of expiredList) {
    const done = await releaseReservation(res.reservationId, 'expired');
    if (done) releasedCount++;
  }
  return releasedCount;
}

/**
 * Ensures an order has an active stock reservation before retrying payment
 */
async function ensureReservationForOrderRetry(orderDoc) {
  if (!orderDoc || !orderDoc.reservationId) return;

  await releaseExpiredReservations();
  const existing = await InventoryReservation.findOne({ reservationId: orderDoc.reservationId });
  if (!existing) return;

  if (existing.status === 'active') {
    // Extend reservation TTL for the retry attempt
    existing.expiresAt = new Date(Date.now() + DEFAULT_RESERVATION_TTL_MINUTES * 60 * 1000);
    await existing.save();
    return;
  }

  if (existing.status === 'expired' || existing.status === 'released') {
    // Re-acquire reservation using the allocated warehouse (or another eligible warehouse)
    const whId = orderDoc.warehouseAllocation?.warehouseId || existing.warehouseId;
    const newRes = await reserveInventoryForOrder({
      orderId: orderDoc.orderId,
      userId: orderDoc.userId,
      warehouseId: whId,
      items: orderDoc.items.map(i => ({ productId: i.productId, quantity: i.quantity, size: i.size })),
      commitImmediately: false
    });
    orderDoc.reservationId = newRes.reservationId;
    await orderDoc.save();
  }
}

/**
 * Restocks committed inventory when an admin cancels a placed/processing order
 */
async function restockCommittedOrder(orderDoc) {
  if (!orderDoc || !orderDoc.reservationId) return null;

  return runWithOptionalTransaction(async (session) => {
    const transitioned = await InventoryReservation.findOneAndUpdate(
      { reservationId: orderDoc.reservationId, status: 'committed' },
      {
        $set: {
          status: 'released',
          releasedAt: new Date(),
          releaseReason: 'order_cancelled_restock'
        }
      },
      { new: true, session }
    );

    if (!transitioned) return null;

    for (const item of transitioned.items) {
      const updatedProd = await Product.findOneAndUpdate(
        {
          customId: item.productId,
          'warehouseInventory.warehouseId': transitioned.warehouseId
        },
        { $inc: { 'warehouseInventory.$.available': item.quantity } },
        { new: true, session }
      );
      if (updatedProd) {
        const hasAnyStock = updatedProd.warehouseInventory.some(w => Number(w.available) > 0);
        if (updatedProd.inStock !== hasAnyStock) {
          updatedProd.inStock = hasAnyStock;
          await updatedProd.save({ session });
        }
      }
    }

    return transitioned.toJSON();
  });
}

/**
 * Lists inventory reservations for Admin inspection
 */
async function getReservations({ status, page = 1, limit = 20 } = {}) {
  await releaseExpiredReservations();

  const query = {};
  if (status && status !== 'all') {
    query.status = String(status).trim();
  }

  const safePage = Math.max(1, parseInt(page, 10) || 1);
  const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (safePage - 1) * safeLimit;

  const [total, reservations] = await Promise.all([
    InventoryReservation.countDocuments(query),
    InventoryReservation.find(query).sort({ createdAt: -1 }).skip(skip).limit(safeLimit)
  ]);

  return {
    total,
    page: safePage,
    limit: safeLimit,
    totalPages: Math.ceil(total / safeLimit) || 1,
    reservations: reservations.map(r => r.toJSON())
  };
}

module.exports = {
  getAllWarehouses,
  getWarehouseDetails,
  createWarehouse,
  updateWarehouse,
  deleteWarehouse,
  setWarehouseStatus,
  getInventoryOverview,
  updateProductWarehouseInventory,
  findEligibleWarehousesForItems,
  reserveInventoryForOrder,
  commitReservation,
  releaseReservation,
  releaseExpiredReservations,
  ensureReservationForOrderRetry,
  restockCommittedOrder,
  getReservations
};
