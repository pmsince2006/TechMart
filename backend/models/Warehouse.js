/**
 * TechMart — Warehouse Mongoose Model
 * Supports multi-warehouse fulfillment centers (Delhi, Hyderabad, Kolkata)
 * with configurable addresses, coordinates, processing times, and active status.
 */

const mongoose = require('mongoose');

const warehouseSchema = new mongoose.Schema(
  {
    warehouseId: {
      type: String,
      required: [true, 'Warehouse ID is required'],
      unique: true,
      trim: true,
      index: true
    },
    warehouseName: {
      type: String,
      required: [true, 'Warehouse name is required'],
      trim: true,
      minlength: [2, 'Warehouse name must be at least 2 characters']
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      index: true
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true
    },
    country: {
      type: String,
      default: 'India',
      trim: true
    },
    fullAddress: {
      type: String,
      default: 'Address Pending Configuration — Populate verified warehouse street address',
      trim: true
    },
    postalCode: {
      type: String,
      default: null,
      trim: true
    },
    latitude: {
      type: Number,
      default: null,
      min: [-90, 'Latitude must be >= -90'],
      max: [90, 'Latitude must be <= 90']
    },
    longitude: {
      type: Number,
      default: null,
      min: [-180, 'Longitude must be >= -180'],
      max: [180, 'Longitude must be <= 180']
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },
    processingTimeHours: {
      type: Number,
      default: 24,
      min: [0, 'Processing time cannot be negative']
    }
  },
  {
    id: false,
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: function (doc, ret) {
        ret.id = ret.warehouseId;
        ret.coordinatesConfigured =
          typeof ret.latitude === 'number' &&
          typeof ret.longitude === 'number' &&
          !isNaN(ret.latitude) &&
          !isNaN(ret.longitude);
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    },
    toObject: {
      virtuals: true,
      transform: function (doc, ret) {
        ret.id = ret.warehouseId;
        ret.coordinatesConfigured =
          typeof ret.latitude === 'number' &&
          typeof ret.longitude === 'number' &&
          !isNaN(ret.latitude) &&
          !isNaN(ret.longitude);
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);

warehouseSchema.virtual('id').get(function () {
  return this.warehouseId;
});

warehouseSchema.virtual('coordinatesConfigured').get(function () {
  return (
    typeof this.latitude === 'number' &&
    typeof this.longitude === 'number' &&
    !isNaN(this.latitude) &&
    !isNaN(this.longitude)
  );
});

const Warehouse = mongoose.model('Warehouse', warehouseSchema);

module.exports = Warehouse;
