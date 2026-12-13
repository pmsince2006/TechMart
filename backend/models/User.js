/**
 * TechMart — User Mongoose Model
 * Demonstrates: Mongoose Schema, Document Validation, Custom Indexes, Safe Serialization, Instance Methods
 * 
 * Strict Security Rules:
 * - passwordHash is never selected by default (select: false).
 * - passwordHash is never exposed in toJSON / toObject serialization.
 * - No pre-save re-hashing hook that would corrupt existing bcrypt hashes.
 * - Preserves custom user IDs (usr_...) via customId field and mapped virtual 'id'.
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Pragmatic email format regex (matches RFC 5322 & HTML5 specification)
const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

const userSchema = new mongoose.Schema(
  {
    customId: {
      type: String,
      required: [true, 'Custom user ID is required'],
      unique: true,
      trim: true,
      index: true
    },
    name: {
      type: String,
      required: [true, 'User name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters']
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: [254, 'Email cannot exceed 254 characters'],
      match: [EMAIL_REGEX, 'Please provide a valid email address'],
      index: true
    },
    role: {
      type: String,
      enum: {
        values: ['customer', 'admin'],
        message: 'Role must be either "customer" or "admin"'
      },
      default: 'customer',
      index: true
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false // Excluded from normal query results by default
    },
    wishlist: {
      type: [String],
      default: []
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    }
  },
  {
    id: false, // Disables default Mongoose ObjectId virtual 'id' so customId mapping works
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: function (doc, ret) {
        ret.id = ret.customId;
        ret.wishlist = ret.wishlist || [];
        ret.isActive = ret.isActive !== false;
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
        return ret;
      }
    },
    toObject: {
      virtuals: true,
      transform: function (doc, ret) {
        ret.id = ret.customId;
        ret.wishlist = ret.wishlist || [];
        ret.isActive = ret.isActive !== false;
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
        return ret;
      }
    }
  }
);

// Virtual property 'id' maps directly to customId for 100% backward compatibility
userSchema.virtual('id').get(function () {
  return this.customId;
});

/**
 * Instance method to verify plaintext password against stored bcrypt hash.
 * Safely guards against missing passwordHash if query did not use .select('+passwordHash').
 * @param {string} candidatePassword 
 * @returns {Promise<boolean>}
 */
userSchema.methods.verifyPassword = async function (candidatePassword) {
  if (!this.passwordHash) {
    throw new Error(
      'Cannot verify password: passwordHash field is not present on this document. ' +
      'Ensure the query explicitly includes .select("+passwordHash").'
    );
  }
  if (!candidatePassword) {
    return false;
  }
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

const User = mongoose.model('User', userSchema);

module.exports = User;
