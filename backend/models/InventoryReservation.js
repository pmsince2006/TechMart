/**
 * TechMart — Inventory Reservation Mongoose Model
 * Prevents overselling by holding temporary reservations during online checkout
 * and transitioning atomically between active, committed, released, and expired states.
 */

const mongoose = require('mongoose');

const reservedItemSchema = new mongoose.Schema(
  {
    productId: {
      type: String,
      required: true,
      trim: true
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'Reserved quantity must be at least 1']
    },
    size: {
      type: String,
      default: null,
      trim: true
    }
  },
  { _id: false }
);

const inventoryReservationSchema = new mongoose.Schema(
  {
    reservationId: {
      type: String,
      required: [true, 'Reservation ID is required'],
      unique: true,
      trim: true,
      index: true
    },
    orderId: {
      type: String,
      required: [true, 'Order ID is required'],
      trim: true,
      index: true
    },
    userId: {
      type: String,
      required: [true, 'User ID is required'],
      trim: true,
      index: true
    },
    warehouseId: {
      type: String,
      required: [true, 'Warehouse ID is required'],
      trim: true,
      index: true
    },
    items: {
      type: [reservedItemSchema],
      required: true
    },
    status: {
      type: String,
      enum: ['active', 'committed', 'released', 'expired'],
      default: 'active',
      index: true
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true
    },
    committedAt: {
      type: Date,
      default: null
    },
    releasedAt: {
      type: Date,
      default: null
    },
    releaseReason: {
      type: String,
      default: null,
      trim: true
    }
  },
  {
    id: false,
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: function (doc, ret) {
        ret.id = ret.reservationId;
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);

inventoryReservationSchema.virtual('id').get(function () {
  return this.reservationId;
});

inventoryReservationSchema.index({ status: 1, expiresAt: 1 });

const InventoryReservation = mongoose.model('InventoryReservation', inventoryReservationSchema);

module.exports = InventoryReservation;
