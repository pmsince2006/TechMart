/**
 * TechMart — Product Catalog Service (MongoDB / Mongoose Powered)
 * Demonstrates: Data Access Object (DAO) pattern, Query filtering, Sorting, Pagination, Polymorphic Catalog Architecture
 *
 * Requirements & Architecture:
 * - Unifies Main Catalogue and Clothing Catalogue in MongoDB with strict isolation via 'catalogType'.
 * - Main catalogue queries target catalogType: 'main'.
 * - Clothing catalogue queries target catalogType: 'clothing'.
 * - Retrieves, updates, and deletes products strictly using stable 'customId' (e.g. 'prod-1', 'cloth-1').
 * - Preserves customId mapping to 'id', and clothingType mapping to 'type'.
 * - Never exposes internal MongoDB '_id' or '__v' to consumers.
 */

const Product = require('../models/Product');
const Order = require('../models/Order');
const storageService = require('./storageService');

const SAMPLE_CATEGORIES = [
  {
    id: 'cat-electronics',
    name: 'Electronics',
    subtitle: 'Hi-Fi Audio, Displays & Gear',
    count: 42,
    image: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=800&q=80',
    filterKey: 'Electronics'
  },
  {
    id: 'cat-fashion',
    name: 'Fashion',
    subtitle: 'Minimalist Apparel & Tailoring',
    count: 36,
    image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=800&q=80',
    filterKey: 'Fashion'
  },
  {
    id: 'cat-home-kitchen',
    name: 'Home & Kitchen',
    subtitle: 'Architectural Lighting & Coffee',
    count: 28,
    image: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80',
    filterKey: 'Home & Kitchen'
  },
  {
    id: 'cat-beauty',
    name: 'Beauty & Personal Care',
    subtitle: 'Precision Grooming & Wellness',
    count: 19,
    image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=800&q=80',
    filterKey: 'Beauty & Personal Care'
  },
  {
    id: 'cat-books',
    name: 'Books',
    subtitle: 'Monographs & Tech Essays',
    count: 15,
    image: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=800&q=80',
    filterKey: 'Books'
  },
  {
    id: 'cat-sports',
    name: 'Sports & Outdoors',
    subtitle: 'Fitness Trackers & Gear',
    count: 22,
    image: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=800&q=80',
    filterKey: 'Sports & Outdoors'
  }
];

/**
 * Escapes special regex characters in user search input to prevent Regex Injection (ReDoS)
 * @param {string} text 
 * @returns {string}
 */
function escapeRegex(text) {
  return text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
}

/**
 * Sanitizes product document to plain JSON object with virtual mappings
 * @param {object} product 
 * @returns {object|null}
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
  safe.stockQuantity = typeof safe.stockQuantity === 'number' ? safe.stockQuantity : null;
  safe.inventoryConfigured = safe.stockQuantity !== null;
  delete safe._id;
  delete safe.__v;
  return safe;
}

/**
 * Returns available store categories
 * @returns {Promise<Array>}
 */
async function getCategories() {
  return SAMPLE_CATEGORIES;
}

/**
 * Loads clothing catalog from MongoDB
 * Targets strictly catalogType: 'clothing'
 * @returns {Promise<Array>}
 */
async function getClothingCatalog() {
  const products = await Product.find({ catalogType: 'clothing' })
    .sort({ createdAt: 1, customId: 1 });
  return products.map(p => sanitizeProduct(p));
}

/**
 * Queries products with multi-criteria filtering, sorting, and pagination
 * Supports catalogType: 'main' | 'clothing' | 'all' and inStock filter
 */
async function queryProducts(options = {}) {
  const {
    category,
    search,
    minPrice,
    maxPrice,
    sortBy,
    page,
    limit,
    catalogType = 'main',
    inStock
  } = options;

  const filter = {};
  if (catalogType && catalogType !== 'all') {
    filter.catalogType = catalogType;
  }

  if (inStock === true || inStock === 'true') {
    filter.inStock = true;
  } else if (inStock === false || inStock === 'false') {
    filter.inStock = false;
  }

  // 1. Filter by category (case-insensitive exact match)
  if (category && category.toLowerCase().trim() !== 'all') {
    const escapedCat = escapeRegex(category.trim());
    filter.category = new RegExp('^' + escapedCat + '$', 'i');
  }

  // 2. Search by name, customId, description, or subcategory (case-insensitive substring)
  if (search && search.trim()) {
    const escapedQuery = escapeRegex(search.trim());
    const searchRegex = new RegExp(escapedQuery, 'i');
    filter.$or = [
      { name: searchRegex },
      { customId: searchRegex },
      { description: searchRegex },
      { subcategory: searchRegex }
    ];
  }

  // 3. Filter by price range
  if (minPrice !== undefined && minPrice !== null) {
    const min = Number(minPrice);
    if (!isNaN(min)) {
      filter.price = { ...(filter.price || {}), $gte: min };
    }
  }

  if (maxPrice !== undefined && maxPrice !== null) {
    const max = Number(maxPrice);
    if (!isNaN(max)) {
      filter.price = { ...(filter.price || {}), $lte: max };
    }
  }

  // 4. Sorting options
  let sort = { createdAt: 1, customId: 1 }; // Natural catalogue order
  if (sortBy) {
    switch (sortBy) {
      case 'price-asc':
        sort = { price: 1, customId: 1 };
        break;
      case 'price-desc':
        sort = { price: -1, customId: 1 };
        break;
      case 'name-asc':
        sort = { name: 1, customId: 1 };
        break;
      case 'name-desc':
        sort = { name: -1, customId: 1 };
        break;
      case 'rating-desc':
        sort = { rating: -1, customId: 1 };
        break;
      case 'newest':
        sort = { customId: -1, createdAt: -1 };
        break;
      default:
        // 'featured' maintains natural catalog order
        sort = { createdAt: 1, customId: 1 };
        break;
    }
  }

  const total = await Product.countDocuments(filter);

  // 5. Pagination
  if (page !== undefined || limit !== undefined) {
    const currentPage = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.max(1, Math.min(100, parseInt(limit, 10) || 10));
    const skip = (currentPage - 1) * pageSize;
    const totalPages = Math.ceil(total / pageSize) || 1;

    const products = await Product.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(pageSize);

    return {
      products: products.map(p => sanitizeProduct(p)),
      total,
      page: currentPage,
      limit: pageSize,
      totalPages
    };
  }

  const products = await Product.find(filter).sort(sort);

  return {
    products: products.map(p => sanitizeProduct(p)),
    total
  };
}

/**
 * Finds single product by customId (e.g. 'prod-1' or 'cloth-1')
 * @param {string} id 
 * @returns {Promise<object|null>}
 */
async function getProductById(id) {
  if (!id) return null;
  const product = await Product.findOne({ customId: id });
  return product ? sanitizeProduct(product) : null;
}

/**
 * Creates a new product record in MongoDB
 * Generates unique application-level customId, enforces valid catalogType
 * @param {object} productData 
 * @returns {Promise<object>}
 */
async function createProduct(productData) {
  const newCustomId = productData.id || productData.customId || `prod-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  const catalogType = productData.catalogType || 'main';
  const hasNumericStock = typeof productData.stockQuantity === 'number' && !Number.isNaN(productData.stockQuantity);
  const stockQuantity = hasNumericStock ? Math.max(0, Math.trunc(productData.stockQuantity)) : null;
  const inStock = hasNumericStock
    ? stockQuantity > 0
    : (productData.inStock !== undefined ? Boolean(productData.inStock) : true);

  const newProduct = await Product.create({
    customId: newCustomId,
    name: productData.name.trim(),
    catalogType,
    category: productData.category.trim(),
    subcategory: productData.subcategory ? productData.subcategory.trim() : 'General',
    price: Number(productData.price),
    originalPrice: productData.originalPrice ? Number(productData.originalPrice) : Number(productData.price),
    discount: productData.discount || null,
    rating: productData.rating !== undefined ? Number(productData.rating) : 5.0,
    reviewsCount: productData.reviewsCount !== undefined ? Number(productData.reviewsCount) : 0,
    badge: productData.badge || null,
    inStock,
    stockQuantity,
    image: productData.image ? productData.image.trim() : 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
    description: productData.description ? productData.description.trim() : '',
    department: productData.department || null,
    clothingType: productData.clothingType || productData.type || null,
    sizes: Array.isArray(productData.sizes) ? productData.sizes : undefined
  });

  return sanitizeProduct(newProduct);
}

/**
 * Full update (PUT) of existing product by customId
 * Prevents accidental mutation of customId and catalogType
 * @param {string} id 
 * @param {object} updateData 
 * @returns {Promise<object|null>}
 */
async function updateProduct(id, updateData) {
  if (!id) return null;
  const product = await Product.findOne({ customId: id });
  if (!product) return null;

  if (updateData.name !== undefined) product.name = updateData.name.trim();
  if (updateData.category !== undefined) product.category = updateData.category.trim();
  if (updateData.subcategory !== undefined) product.subcategory = updateData.subcategory.trim();
  if (updateData.price !== undefined) product.price = Number(updateData.price);
  if (updateData.originalPrice !== undefined) {
    product.originalPrice = (updateData.originalPrice === null || updateData.originalPrice === '')
      ? null
      : Number(updateData.originalPrice);
  }
  if (updateData.discount !== undefined) product.discount = updateData.discount || null;
  if (updateData.rating !== undefined && updateData.rating !== '' && updateData.rating !== null) {
    product.rating = Number(updateData.rating);
  }
  if (updateData.reviewsCount !== undefined && updateData.reviewsCount !== '' && updateData.reviewsCount !== null) {
    product.reviewsCount = Number(updateData.reviewsCount);
  }
  if (updateData.badge !== undefined) product.badge = updateData.badge || null;
  if (updateData.stockQuantity !== undefined) {
    if (updateData.stockQuantity === null || updateData.stockQuantity === '') {
      product.stockQuantity = null;
    } else {
      const qty = Math.max(0, Math.trunc(Number(updateData.stockQuantity)));
      product.stockQuantity = qty;
      product.inStock = qty > 0;
    }
  }
  if (updateData.inStock !== undefined && (product.stockQuantity === null || updateData.stockQuantity === null || updateData.stockQuantity === '')) {
    product.inStock = Boolean(updateData.inStock);
  }
  if (updateData.image !== undefined && updateData.image) product.image = updateData.image;
  if (updateData.description !== undefined) product.description = updateData.description.trim();
  if (updateData.department !== undefined) product.department = updateData.department || null;
  if (updateData.clothingType !== undefined || updateData.type !== undefined) {
    product.clothingType = updateData.clothingType || updateData.type || null;
  }
  if (updateData.sizes !== undefined) product.sizes = Array.isArray(updateData.sizes) ? updateData.sizes : undefined;

  await product.save();
  return sanitizeProduct(product);
}

/**
 * Partial update (PATCH) of existing product
 * @param {string} id 
 * @param {object} patchData 
 * @returns {Promise<object|null>}
 */
async function patchProduct(id, patchData) {
  return updateProduct(id, patchData);
}

/**
 * Permanently deletes a product by customId.
 * Rejects deletion with 409 Conflict if the product is referenced by existing historical orders.
 * @param {string} id
 * @returns {Promise<object|null>}
 */
async function deleteProduct(id) {
  if (!id) return null;
  const cleanId = String(id).trim();
  const product = await Product.findOne({ customId: cleanId });
  if (!product) return null;

  const hasOrders = await Order.exists({ 'items.productId': cleanId });
  if (hasOrders) {
    const err = new Error(
      `Cannot delete product '${product.name}' because it is referenced by existing orders. Set its stock to 0 (Out of Stock) instead.`
    );
    err.status = 409;
    throw err;
  }

  const deleted = await Product.findOneAndDelete({ customId: cleanId });
  if (!deleted) return null;

  // Clean up local uploaded image if unused
  if (deleted.image && deleted.image.startsWith('/uploads/')) {
    await storageService.deleteFile(deleted.image);
  }

  return sanitizeProduct(deleted);
}

/**
 * Associates an uploaded image URL with a product
 * @param {string} id 
 * @param {string} imageUrl 
 * @returns {Promise<object|null>}
 */
async function updateProductImage(id, imageUrl) {
  if (!id) return null;
  const product = await Product.findOne({ customId: id });
  if (!product) return null;

  const oldImage = product.image;
  product.image = imageUrl;
  await product.save();

  // Clean up previous image if it was a local upload and differs from new one
  if (oldImage && oldImage.startsWith('/uploads/') && oldImage !== imageUrl) {
    await storageService.deleteFile(oldImage);
  }

  return sanitizeProduct(product);
}

module.exports = {
  getCategories,
  getClothingCatalog,
  queryProducts,
  getProductById,
  createProduct,
  updateProduct,
  patchProduct,
  deleteProduct,
  updateProductImage
};
