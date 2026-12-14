/**
 * TechMart — Order Mongoose Model
 * Demonstrates: Transaction Snapshot Persistence, Document Schemas, Subdocuments, Custom Indexes,
 * Payment Gateway Integration, Warehouse Allocation Snapshots, and Safe Serialization
 */

const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    productId: {
      type: String,
      required: [true, 'Product ID is required'],
      trim: true
    },
    productName: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true
    },
    image: {
      type: String,
      default: '',
      trim: true
    },
    category: {
      type: String,
      default: 'General',
      trim: true
    },
    unitPrice: {
      type: Number,
      required: [true, 'Unit price is required'],
      min: [0, 'Unit price cannot be negative']
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be at least 1']
    },
    size: {
      type: String,
      default: null,
      trim: true
    },
    lineTotal: {
      type: Number,
      required: [true, 'Line total is required'],
      min: [0, 'Line total cannot be negative']
    }
  },
  { _id: false }
);

const shippingAddressSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [100, 'Full name cannot exceed 100 characters']
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      minlength: [7, 'Phone number must be at least 7 digits'],
      maxlength: [20, 'Phone number cannot exceed 20 digits']
    },
    addressLine1: {
      type: String,
      required: [true, 'Address line 1 is required'],
      trim: true,
      maxlength: [200, 'Address line 1 cannot exceed 200 characters']
    },
    addressLine2: {
      type: String,
      default: '',
      trim: true,
      maxlength: [200, 'Address line 2 cannot exceed 200 characters']
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      maxlength: [100, 'City cannot exceed 100 characters']
    },
    state: {
      type: String,
      required: [true, 'State / Province is required'],
      trim: true,
      maxlength: [100, 'State cannot exceed 100 characters']
    },
    postalCode: {
      type: String,
      required: [true, 'Postal code is required'],
      trim: true,
      maxlength: [20, 'Postal code cannot exceed 20 characters']
    },
    country: {
      type: String,
      default: 'India',
      trim: true,
      maxlength: [100, 'Country cannot exceed 100 characters']
    }
  },
  { _id: false }
);

const warehouseAllocationSchema = new mongoose.Schema(
  {
    warehouseId: {
      type: String,
      required: true,
      trim: true
    },
    warehouseName: {
      type: String,
      required: true,
      trim: true
    },
    city: {
      type: String,
      required: true,
      trim: true
    },
    state: {
      type: String,
      default: '',
      trim: true
    },
    distanceKm: {
      type: Number,
      default: null
    },
    indicativeDistanceKm: {
      type: Number,
      default: null
    },
    estimationMethod: {
      type: String,
      default: null,
      trim: true
    },
    roadDurationMinutes: {
      type: Number,
      default: null
    },
    estimatedDeliveryWindow: {
      type: String,
      default: '',
      trim: true
    },
    estimatedMinDays: {
      type: Number,
      default: null
    },
    estimatedMaxDays: {
      type: Number,
      default: null
    },
    isIndicativeEstimate: {
      type: Boolean,
      default: true
    },
    fallbackUsed: {
      type: Boolean,
      default: false
    },
    calculatedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      required: [true, 'Order custom ID is required'],
      unique: true,
      trim: true,
      index: true
    },
    userId: {
      type: String,
      required: [true, 'User ID is required'],
      trim: true,
      index: true
    },
    items: {
      type: [orderItemSchema],
      required: [true, 'Order items are required'],
      validate: {
        validator: function (items) {
          return Array.isArray(items) && items.length > 0;
        },
        message: 'Order must contain at least one item'
      }
    },
    subtotal: {
      type: Number,
      required: [true, 'Subtotal is required'],
      min: [0, 'Subtotal cannot be negative']
    },
    shippingCharge: {
      type: Number,
      required: [true, 'Shipping charge is required'],
      min: [0, 'Shipping charge cannot be negative']
    },
    totalAmount: {
      type: Number,
      required: [true, 'Total amount is required'],
      min: [0, 'Total amount cannot be negative']
    },
    shippingAddress: {
      type: shippingAddressSchema,
      required: [true, 'Shipping address is required']
    },
    orderStatus: {
      type: String,
      enum: {
        values: ['pending_payment', 'placed', 'processing', 'shipped', 'delivered', 'cancelled'],
        message: 'Invalid order status'
      },
      default: 'placed',
      index: true
    },
    paymentStatus: {
      type: String,
      enum: {
        values: ['awaiting_payment', 'pending', 'unpaid', 'paid', 'failed', 'refunded'],
        message: 'Invalid payment status'
      },
      default: 'awaiting_payment',
      index: true
    },
    paymentMethod: {
      type: String,
      default: 'pay_on_delivery',
      trim: true
    },
    paymentProvider: {
      type: String,
      enum: {
        values: ['cod', 'razorpay'],
        message: 'Invalid payment provider'
      },
      default: 'cod',
      index: true
    },
    razorpayOrderId: {
      type: String,
      default: undefined,
      trim: true
    },
    razorpayPaymentId: {
      type: String,
      default: undefined,
      trim: true
    },
    paymentVerifiedAt: {
      type: Date,
      default: null
    },
    paymentFailureReason: {
      type: String,
      default: null,
      trim: true
    },
    refundId: {
      type: String,
      default: null,
      trim: true
    },
    refundedAt: {
      type: Date,
      default: null
    },
    reservationId: {
      type: String,
      default: null,
      index: true
    },
    stockDeducted: {
      type: Boolean,
      default: false
    },
    warehouseAllocation: {
      type: warehouseAllocationSchema,
      default: null
    },
    idempotencyKey: {
      type: String,
      default: undefined,
      trim: true
    }
  },
  {
    id: false, // Disables default Mongoose ObjectId virtual 'id'
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: function (doc, ret) {
        ret.id = ret.orderId;
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    },
    toObject: {
      virtuals: true,
      transform: function (doc, ret) {
        ret.id = ret.orderId;
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);

// Virtual property 'id' maps directly to orderId
orderSchema.virtual('id').get(function () {
  return this.orderId;
});

// Compound index for querying user orders in reverse chronological order
orderSchema.index({ userId: 1, createdAt: -1 });

// Sparse unique index for idempotency keys (ignores documents without idempotencyKey)
orderSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });

// Sparse unique indexes for Razorpay identifiers to prevent cross-order reuse
orderSchema.index({ razorpayOrderId: 1 }, { unique: true, sparse: true });
orderSchema.index({ razorpayPaymentId: 1 }, { unique: true, sparse: true });

const Order = mongoose.model('Order', orderSchema);

module.exports = Order;
