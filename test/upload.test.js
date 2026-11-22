/**
 * TechMart Test Suite — Multer File Upload Tests
 * Demonstrates: Multipart Form Uploads, MIME Filtering, Path Traversal Defense, Static Upload Serving
 */

const fs = require('fs');
const path = require('path');
const { uploadRequest, request } = require('./helpers');
const config = require('../backend/config/environment');

async function runUploadTests(assert, { adminCookie, customerCookie }) {
  console.log('\n--- 4. Testing Multer File Upload ---');

  // Minimal 1x1 PNG Buffer
  const validPngBuffer = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64'
  );

  // 4.1 Upload without auth -> 401
  const unauthUpload = await uploadRequest('/api/products/prod-1/image', 'test.png', validPngBuffer, 'image/png');
  assert(unauthUpload.statusCode === 401, 'Unauthenticated upload rejected with 401 Unauthorized');

  // 4.2 Upload with customer role -> 403
  const custUpload = await uploadRequest('/api/products/prod-1/image', 'test.png', validPngBuffer, 'image/png', customerCookie);
  assert(custUpload.statusCode === 403, 'Customer role upload rejected with 403 Forbidden');

  // 4.3 Upload invalid file type (e.g., text/plain) -> 400
  const invalidFileBuffer = Buffer.from('console.log("malicious code");', 'utf8');
  const badTypeUpload = await uploadRequest(
    '/api/products/prod-1/image',
    'malicious.js',
    invalidFileBuffer,
    'application/javascript',
    adminCookie
  );
  assert(badTypeUpload.statusCode === 400, 'Non-image file upload rejected with 400 Bad Request');
  assert(badTypeUpload.body.message.includes('Only JPEG, PNG, WebP'), 'Rejection message cites image format restriction');

  // 4.4 Valid PNG Upload by Admin
  const validUpload = await uploadRequest(
    '/api/products/prod-1/image',
    'headphone-studio.png',
    validPngBuffer,
    'image/png',
    adminCookie
  );
  assert(validUpload.statusCode === 200 && validUpload.body.success === true, 'Admin upload of valid PNG returns 200 OK');
  assert(validUpload.body.imageUrl && validUpload.body.imageUrl.startsWith('/uploads/'), 'Upload response returns relative /uploads/ URL');

  const uploadedFilename = path.basename(validUpload.body.imageUrl);
  const diskPath = path.join(config.paths.uploads, uploadedFilename);
  assert(fs.existsSync(diskPath), 'Uploaded file is safely saved in backend/uploads/ on disk');

  // 4.5 Static Serving of Uploaded Image
  const serveRes = await request({ path: validUpload.body.imageUrl, method: 'GET' });
  assert(serveRes.statusCode === 200, 'Express static middleware serves uploaded image at /uploads/<filename>');

  // 4.6 Upload to Non-Existent Product -> 404 and discarded
  const nonExistUpload = await uploadRequest(
    '/api/products/non-existent-prod/image',
    'temp.png',
    validPngBuffer,
    'image/png',
    adminCookie
  );
  assert(nonExistUpload.statusCode === 404, 'Upload targeting non-existent product returns 404 Not Found');

  // Clean up test image from disk
  try {
    if (fs.existsSync(diskPath)) fs.unlinkSync(diskPath);
  } catch {}
}

module.exports = runUploadTests;
