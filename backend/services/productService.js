/**
 * TechMart — Product Catalog Service
 * Demonstrates: Data Access Object (DAO) pattern, Query filtering, Sorting, Pagination, Atomic File Mutations
 */

const { readJsonFile, writeJsonFile } = require('../utils/fileUtils');
const storageService = require('./storageService');
const config = require('../config/environment');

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
 * Returns available store categories
 */
async function getCategories() {
  return SAMPLE_CATEGORIES;
}

/**
 * Loads raw products from persistent file
 */
async function loadRawProducts() {
  return readJsonFile(config.paths.productsFile, []);
}

/**
 * Saves raw products atomically
 */
async function saveRawProducts(products) {
  return writeJsonFile(config.paths.productsFile, products);
}

/**
 * Loads clothing catalog from persistent file
 */
async function getClothingCatalog() {
  return readJsonFile(config.paths.clothingFile, []);
}

/**
 * Queries products with multi-criteria filtering, sorting, and pagination
 * @param {object} options
 * @returns {Promise<{ products: Array, total: number, page?: number, limit?: number, totalPages?: number }>}
 */
async function queryProducts(options = {}) {
  let products = await loadRawProducts();

  const {
    category,
    search,
    minPrice,
    maxPrice,
    sortBy,
    page,
    limit
  } = options;

  // 1. Filter by category
  if (category) {
    const cat = category.toLowerCase().trim();
    products = products.filter(p => p.category && p.category.toLowerCase() === cat);
  }

  // 2. Search by name, description, or subcategory
  if (search) {
    const q = search.toLowerCase().trim();
    products = products.filter(p => {
      const nameMatch = p.name && p.name.toLowerCase().includes(q);
      const descMatch = p.description && p.description.toLowerCase().includes(q);
      const subMatch = p.subcategory && p.subcategory.toLowerCase().includes(q);
      return nameMatch || descMatch || subMatch;
    });
  }

  // 3. Filter by price range
  if (minPrice !== undefined && minPrice !== null) {
    const min = Number(minPrice);
    if (!isNaN(min)) {
      products = products.filter(p => Number(p.price) >= min);
    }
  }

  if (maxPrice !== undefined && maxPrice !== null) {
    const max = Number(maxPrice);
    if (!isNaN(max)) {
      products = products.filter(p => Number(p.price) <= max);
    }
  }

  // 4. Sorting
  if (sortBy) {
    switch (sortBy) {
      case 'price-asc':
        products.sort((a, b) => Number(a.price) - Number(b.price));
        break;
      case 'price-desc':
        products.sort((a, b) => Number(b.price) - Number(a.price));
        break;
      case 'name-asc':
        products.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        break;
      case 'name-desc':
        products.sort((a, b) => (b.name || '').localeCompare(a.name || ''));
        break;
      case 'rating-desc':
        products.sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0));
        break;
      case 'newest':
        // Descending by id or timestamp
        products.sort((a, b) => (b.id || '').localeCompare(a.id || ''));
        break;
      default:
        // 'featured' maintains natural catalog order
        break;
    }
  }

  const total = products.length;

  // 5. Pagination
  if (page !== undefined || limit !== undefined) {
    const currentPage = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.max(1, Math.min(100, parseInt(limit, 10) || 10));
    const startIndex = (currentPage - 1) * pageSize;
    const paginated = products.slice(startIndex, startIndex + pageSize);
    const totalPages = Math.ceil(total / pageSize) || 1;

    return {
      products: paginated,
      total,
      page: currentPage,
      limit: pageSize,
      totalPages
    };
  }

  return {
    products,
    total
  };
}

/**
 * Finds single product by ID
 * @param {string} id 
 * @returns {Promise<object|null>}
 */
async function getProductById(id) {
  const products = await loadRawProducts();
  return products.find(p => p.id === id) || null;
}

/**
 * Creates a new product record
 * @param {object} productData 
 * @returns {Promise<object>}
 */
async function createProduct(productData) {
  const products = await loadRawProducts();

  const newId = productData.id || `prod-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

  const newProduct = {
    id: newId,
    name: productData.name.trim(),
    category: productData.category.trim(),
    subcategory: productData.subcategory ? productData.subcategory.trim() : 'General',
    price: Number(productData.price),
    originalPrice: productData.originalPrice ? Number(productData.originalPrice) : Number(productData.price),
    discount: productData.discount || null,
    rating: productData.rating !== undefined ? Number(productData.rating) : 5.0,
    reviewsCount: productData.reviewsCount !== undefined ? Number(productData.reviewsCount) : 0,
    badge: productData.badge || null,
    inStock: productData.inStock !== undefined ? Boolean(productData.inStock) : true,
    image: productData.image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
    description: productData.description ? productData.description.trim() : '',
    createdAt: new Date().toISOString()
  };

  products.push(newProduct);
  await saveRawProducts(products);

  return newProduct;
}

/**
 * Full update (PUT) of existing product
 * @param {string} id 
 * @param {object} updateData 
 * @returns {Promise<object|null>}
 */
async function updateProduct(id, updateData) {
  const products = await loadRawProducts();
  const index = products.findIndex(p => p.id === id);
  if (index === -1) return null;

  const existing = products[index];

  const updated = {
    ...existing,
    name: updateData.name !== undefined ? updateData.name.trim() : existing.name,
    category: updateData.category !== undefined ? updateData.category.trim() : existing.category,
    subcategory: updateData.subcategory !== undefined ? updateData.subcategory.trim() : existing.subcategory,
    price: updateData.price !== undefined ? Number(updateData.price) : existing.price,
    originalPrice: updateData.originalPrice !== undefined ? Number(updateData.originalPrice) : existing.originalPrice,
    discount: updateData.discount !== undefined ? updateData.discount : existing.discount,
    rating: updateData.rating !== undefined ? Number(updateData.rating) : existing.rating,
    reviewsCount: updateData.reviewsCount !== undefined ? Number(updateData.reviewsCount) : existing.reviewsCount,
    badge: updateData.badge !== undefined ? updateData.badge : existing.badge,
    inStock: updateData.inStock !== undefined ? Boolean(updateData.inStock) : existing.inStock,
    image: updateData.image !== undefined ? updateData.image : existing.image,
    description: updateData.description !== undefined ? updateData.description.trim() : existing.description,
    updatedAt: new Date().toISOString()
  };

  products[index] = updated;
  await saveRawProducts(products);

  return updated;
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
 * Deletes a product by ID
 * @param {string} id 
 * @returns {Promise<object|null>}
 */
async function deleteProduct(id) {
  const products = await loadRawProducts();
  const index = products.findIndex(p => p.id === id);
  if (index === -1) return null;

  const [deleted] = products.splice(index, 1);
  await saveRawProducts(products);

  // If product used an uploaded image, clean it up from disk
  if (deleted.image && deleted.image.startsWith('/uploads/')) {
    await storageService.deleteFile(deleted.image);
  }

  return deleted;
}

/**
 * Associates an uploaded image URL with a product
 * @param {string} id 
 * @param {string} imageUrl 
 * @returns {Promise<object|null>}
 */
async function updateProductImage(id, imageUrl) {
  const products = await loadRawProducts();
  const product = products.find(p => p.id === id);
  if (!product) return null;

  const oldImage = product.image;
  product.image = imageUrl;
  product.updatedAt = new Date().toISOString();

  await saveRawProducts(products);

  // Clean up previous image if it was a local upload and differs from new one
  if (oldImage && oldImage.startsWith('/uploads/') && oldImage !== imageUrl) {
    await storageService.deleteFile(oldImage);
  }

  return product;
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
