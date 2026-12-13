/**
 * TechMart — Geocoding Result Cache Model
 * Stores verified Google Geocoding coordinates per normalized address/PIN key with TTL expiration
 * to reduce redundant API quota usage and accelerate checkout delivery estimation.
 */

const mongoose = require('mongoose');

const geocodeCacheSchema = new mongoose.Schema(
  {
    cacheKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true
    },
    formattedAddress: {
      type: String,
      default: '',
      trim: true
    },
    latitude: {
      type: Number,
      required: true
    },
    longitude: {
      type: Number,
      required: true
    },
    postalCode: {
      type: String,
      default: '',
      trim: true
    },
    country: {
      type: String,
      default: 'India',
      trim: true
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days TTL
    }
  },
  {
    timestamps: true
  }
);

geocodeCacheSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const GeocodeCache = mongoose.model('GeocodeCache', geocodeCacheSchema);

module.exports = GeocodeCache;
