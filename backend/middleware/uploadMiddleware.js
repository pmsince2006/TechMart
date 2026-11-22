/**
 * TechMart — Multer File Upload Middleware
 * Demonstrates: Multipart form data parsing, MIME type validation, File size restrictions, Safe unique filenames
 */

const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const config = require('../config/environment');

// 1. Configure Multer Disk Storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, config.paths.uploads);
  },
  filename: (req, file, cb) => {
    // Generate safe, collision-resistant unique filename: prod-img-<timestamp>-<randomHex>.<ext>
    const ext = path.extname(file.originalname).toLowerCase();
    const randomHex = crypto.randomBytes(8).toString('hex');
    const safeName = `prod-img-${Date.now()}-${randomHex}${ext}`;
    cb(null, safeName);
  }
});

// 2. MIME Type & Extension Whitelist Validator
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif'
]);

const ALLOWED_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif'
]);

function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  const mime = file.mimetype.toLowerCase();

  if (ALLOWED_MIME_TYPES.has(mime) && ALLOWED_EXTENSIONS.has(ext)) {
    cb(null, true);
  } else {
    const error = new Error('Invalid file type. Only JPEG, PNG, WebP, and GIF images are permitted.');
    error.statusCode = 400;
    cb(error, false);
  }
}

// 3. Multer Instance with 5MB Max File Size
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5 MB limit
  }
});

/**
 * Middleware wrapper for single 'image' file upload with integrated error handling
 */
function uploadProductImage(req, res, next) {
  const uploader = upload.single('image');

  uploader(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            success: false,
            message: 'Uploaded image exceeds the 5MB file size limit.'
          });
        }
        return res.status(400).json({
          success: false,
          message: `Upload error: ${err.message}`
        });
      }
      return res.status(400).json({
        success: false,
        message: err.message || 'File upload rejected.'
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image file uploaded. Form field must be named "image".'
      });
    }

    next();
  });
}

module.exports = {
  upload,
  uploadProductImage
};
