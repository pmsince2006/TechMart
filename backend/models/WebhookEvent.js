/**
 * TechMart — Processed Webhook Event Model
 * Guarantees strict idempotency for Razorpay webhook retries without duplicate side effects.
 */

const mongoose = require('mongoose');

const webhookEventSchema = new mongoose.Schema(
  {
    eventId: {
      type: String,
      required: [true, 'Webhook eventId is required'],
      unique: true,
      trim: true,
      index: true
    },
    eventType: {
      type: String,
      required: true,
      trim: true
    },
    provider: {
      type: String,
      default: 'razorpay',
      trim: true
    },
    razorpayOrderId: {
      type: String,
      default: null,
      trim: true
    },
    razorpayPaymentId: {
      type: String,
      default: null,
      trim: true
    },
    processedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

const WebhookEvent = mongoose.model('WebhookEvent', webhookEventSchema);

module.exports = WebhookEvent;
