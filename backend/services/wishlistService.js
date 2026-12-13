/**
 * TechMart — Wishlist Service (MongoDB / Mongoose Powered)
 * Demonstrates: User-specific data isolation, Atomic MongoDB mutations ($addToSet, $pull),
 * Data sanitization, and Referential integrity with Product collection
 */

const User = require('../models/User');
const Product = require('../models/Product');

/**
 * Sanitizes a product document to plain object without _id or __v
 * @param {object} product 
 * @returns {object}
 */
function sanitizeProduct(product) {
  if (!product) return null;
  if (typeof product.toJSON === 'function') {
    return product.toJSON();
  }
  const safe = { ...product };
  if (safe.customId && !safe.id) {
    safe.id = safe.customId;
  }
  if (safe.clothingType && !safe.type) {
    safe.type = safe.clothingType;
  }
  delete safe._id;
  delete safe.__v;
  return safe;
}

/**
 * Retrieves the authenticated user's wishlist populated with product details
 * @param {string} userCustomId 
 * @returns {Promise<Array<object>>}
 */
async function getWishlist(userCustomId) {
  if (!userCustomId) return [];

  const user = await User.findOne({ customId: userCustomId });
  if (!user || !Array.isArray(user.wishlist) || user.wishlist.length === 0) {
    return [];
  }

  // Find all products whose customId matches items in user's wishlist
  const products = await Product.find({ customId: { $in: user.wishlist } });

  // Map products for fast lookup and preserve user addition order
  const productMap = new Map();
  for (const prod of products) {
    const clean = sanitizeProduct(prod);
    productMap.set(clean.id, clean);
  }

  const orderedList = [];
  for (const pid of user.wishlist) {
    if (productMap.has(pid)) {
      orderedList.push(productMap.get(pid));
    }
  }

  return orderedList;
}

/**
 * Adds a product to the authenticated user's wishlist
 * Prevents duplicates via MongoDB $addToSet and verifies product exists
 * @param {string} userCustomId 
 * @param {string} productId 
 * @returns {Promise<{ wishlist: Array<object>, addedProduct: object }>}
 */
async function addToWishlist(userCustomId, productId) {
  if (!userCustomId) {
    const err = new Error('Authentication required.');
    err.status = 401;
    throw err;
  }

  if (!productId || typeof productId !== 'string') {
    const err = new Error('Product ID is required.');
    err.status = 400;
    throw err;
  }

  const cleanProductId = productId.trim();

  // Validate product existence and ensure archived products cannot be wishlisted
  const product = await Product.findOne({ customId: cleanProductId, isArchived: { $ne: true } });
  if (!product) {
    const err = new Error(`Product with ID '${cleanProductId}' not found.`);
    err.status = 404;
    throw err;
  }

  // Atomic update: $addToSet guarantees duplicate prevention
  await User.findOneAndUpdate(
    { customId: userCustomId },
    { $addToSet: { wishlist: cleanProductId } },
    { returnDocument: 'after' }
  );

  const updatedWishlist = await getWishlist(userCustomId);
  return {
    wishlist: updatedWishlist,
    addedProduct: sanitizeProduct(product)
  };
}

/**
 * Removes a product from the authenticated user's wishlist
 * @param {string} userCustomId 
 * @param {string} productId 
 * @returns {Promise<Array<object>>}
 */
async function removeFromWishlist(userCustomId, productId) {
  if (!userCustomId) {
    const err = new Error('Authentication required.');
    err.status = 401;
    throw err;
  }

  if (!productId || typeof productId !== 'string') {
    const err = new Error('Product ID is required.');
    err.status = 400;
    throw err;
  }

  const cleanProductId = productId.trim();

  // Atomic update: $pull removes the matching item from array
  await User.findOneAndUpdate(
    { customId: userCustomId },
    { $pull: { wishlist: cleanProductId } },
    { returnDocument: 'after' }
  );

  return getWishlist(userCustomId);
}

module.exports = {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  sanitizeProduct
};
