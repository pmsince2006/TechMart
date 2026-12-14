/**
 * TechMart — Product Mongoose Model
 * Demonstrates: Document Polymorphism, Compound Indexing, Text Search, Safe Serialization
 * 
 * Unifies Main Catalogue and Clothing Catalogue into a high-performance, single-collection architecture
 * using 'catalogType' ('main' | 'clothing') to reliably differentiate inventory sources while
 * preserving 100% field fidelity for both datasets.
 */

const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    customId: {
      type: String,
      required: [true, 'Product custom ID is required'],
      unique: true,
      trim: true,
      index: true
    },
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      minlength: [2, 'Product name must be at least 2 characters']
    },
    catalogType: {
      type: String,
      enum: {
        values: ['main', 'clothing'],
        message: 'catalogType must be either "main" or "clothing"'
      },
      default: 'main',
      index: true
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      index: true
    },
    subcategory: {
      type: String,
      default: 'General',
      trim: true,
      index: true
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price must be a non-negative number'],
      index: true
    },
    originalPrice: {
      type: Number,
      min: [0, 'Original price must be a non-negative number'],
      default: null
    },
    discount: {
      type: String,
      default: null,
      trim: true
    },
    rating: {
      type: Number,
      default: 5.0,
      min: [0, 'Rating cannot be less than 0'],
      max: [5, 'Rating cannot exceed 5'],
      index: true
    },
    reviewsCount: {
      type: Number,
      default: 0,
      min: [0, 'Reviews count cannot be negative']
    },
    badge: {
      type: String,
      default: null,
      trim: true
    },
    inStock: {
      type: Boolean,
      default: true,
      index: true
    },
    stockQuantity: {
      type: Number,
      default: null,
      min: [0, 'Stock quantity cannot be negative']
    },
    image: {
      type: String,
      required: [true, 'Product image URL is required'],
      trim: true
    },
    description: {
      type: String,
      default: '',
      trim: true
    },

    // -------------------------------------------------------------
    // Clothing-Specific Catalogue Fields (Preserves clothing.json)
    // -------------------------------------------------------------
    department: {
      type: String,
      enum: {
        values: ['Men', 'Women', 'Unisex', null],
        message: 'Department must be Men, Women, or Unisex'
      },
      default: null,
      index: true
    },
    clothingType: {
      type: String,
      default: null,
      trim: true
    },
    sizes: {
      type: [String],
      default: undefined
    }
  },
  {
    id: false, // Disables default Mongoose ObjectId virtual 'id' so customId mapping works
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: function (doc, ret) {
        ret.id = ret.customId;
        // Expose 'type' alias for clothing records if clothingType is defined
        if (ret.clothingType && !ret.type) {
          ret.type = ret.clothingType;
        }
        ret.stockQuantity = typeof ret.stockQuantity === 'number' ? ret.stockQuantity : null;
        ret.inventoryConfigured = ret.stockQuantity !== null;
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    },
    toObject: {
      virtuals: true,
      transform: function (doc, ret) {
        ret.id = ret.customId;
        if (ret.clothingType && !ret.type) {
          ret.type = ret.clothingType;
        }
        ret.stockQuantity = typeof ret.stockQuantity === 'number' ? ret.stockQuantity : null;
        ret.inventoryConfigured = ret.stockQuantity !== null;
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);

// Virtual property 'id' maps directly to customId
productSchema.virtual('id').get(function () {
  return this.customId;
});

// Virtual property 'type' maps to clothingType for clothing consumers
productSchema.virtual('type').get(function () {
  return this.clothingType;
});

// -------------------------------------------------------------
// Indexes Justified by TechMart Query Patterns
// -------------------------------------------------------------

// 1. Compound Index for Category Browse & Price Sorting:
// Matches: GET /api/products?category=Electronics&sortBy=price-asc
productSchema.index({ category: 1, price: 1 });

// 2. Compound Index for Catalog Type Filtering & InStock status:
// Matches: GET /api/products or GET /api/clothing in-stock queries
productSchema.index({ catalogType: 1, inStock: 1 });

// 3. Text Search Index for Name, Subcategory, and Description:
// Matches: GET /api/products?search=wireless
productSchema.index(
  {
    name: 'text',
    subcategory: 'text',
    description: 'text'
  },
  {
    weights: {
      name: 10,
      subcategory: 5,
      description: 1
    },
    name: 'ProductTextSearchIndex'
  }
);

// Derive inStock automatically whenever global stockQuantity is configured
productSchema.pre('save', function () {
  if (typeof this.stockQuantity === 'number' && !Number.isNaN(this.stockQuantity)) {
    this.inStock = this.stockQuantity > 0;
  }
});

const Product = mongoose.model('Product', productSchema);

module.exports = Product;
