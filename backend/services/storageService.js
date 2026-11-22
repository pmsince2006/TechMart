/**
 * TechMart — Storage Service Abstraction
 * Demonstrates: Storage Service Pattern, Local Disk Storage, Cloud Provider Interface, Path Traversal Defense
 */

const fs = require('fs').promises;
const fsSync = require('fs');
const path = require('path');
const config = require('../config/environment');

/**
 * Storage Provider Interface
 * In a production multi-tenant deployment, this interface can be implemented
 * by AWS S3, Google Cloud Storage, or Cloudinary without altering controller logic.
 */
class LocalDiskStorageProvider {
  constructor(uploadsDir) {
    this.uploadsDir = uploadsDir;
    // Ensure destination directory exists on startup
    if (!fsSync.existsSync(this.uploadsDir)) {
      fsSync.mkdirSync(this.uploadsDir, { recursive: true });
    }
  }

  /**
   * Generates a safe public URL path for Express static serving
   * @param {string} filename 
   * @returns {string}
   */
  getPublicUrl(filename) {
    return `/uploads/${filename}`;
  }

  /**
   * Deletes a file from the uploads directory with path traversal protection.
   * @param {string} filenameOrUrl 
   * @returns {Promise<boolean>}
   */
  async deleteFile(filenameOrUrl) {
    if (!filenameOrUrl) return false;

    // Extract bare filename if full URL or relative path was passed
    const filename = path.basename(filenameOrUrl);
    const resolvedPath = path.resolve(this.uploadsDir, filename);

    // Security Guard: Prevent directory traversal attack (e.g. '../../etc/passwd')
    if (!resolvedPath.startsWith(this.uploadsDir)) {
      console.warn(`[Security Alert] Blocked directory traversal attempt: ${filenameOrUrl}`);
      return false;
    }

    try {
      await fs.unlink(resolvedPath);
      return true;
    } catch (err) {
      if (err.code !== 'ENOENT') {
        console.error(`[Storage Warning] Failed to delete file ${resolvedPath}:`, err.message);
      }
      return false;
    }
  }

  /**
   * Cloud Migration Hook
   * Demonstrates how an AWS S3 or Cloudinary SDK would be plugged in:
   * e.g., const s3 = new AWS.S3(); await s3.upload({ Bucket, Key, Body }).promise();
   */
  async uploadToCloud(_buffer, _filename, _mimeType) {
    throw new Error('Cloud storage provider not configured. Using local disk storage.');
  }
}

const storageService = new LocalDiskStorageProvider(config.paths.uploads);

module.exports = storageService;
