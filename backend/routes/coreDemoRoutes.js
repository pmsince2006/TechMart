/**
 * TechMart — Node.js Core Modules Demonstration Router
 * Demonstrates: Streams, Buffers, Crypto, Path, FS
 */

const express = require('express');
const router = express.Router();
const fs = require('fs');
const crypto = require('crypto');
const config = require('../config/environment');

/**
 * 1. Syllabus Demonstration: Node.js Streams
 * GET /api/demo/stream-products
 * Demonstrates fs.createReadStream() piped directly to HTTP response stream
 */
router.get('/stream-products', (req, res, _next) => {
  const filePath = config.paths.productsFile;

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      return res.status(404).json({ success: false, message: 'Products data file not found' });
    }

    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': stats.size,
      'X-Demonstration': 'Node.js Core fs.createReadStream piped to HTTP response'
    });

    const readStream = fs.createReadStream(filePath);
    readStream.on('error', (streamErr) => {
      console.error('[Stream Error]', streamErr);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Stream reading failure' });
      }
    });

    // Pipe readable stream to writable HTTP response stream
    readStream.pipe(res);
  });
});

/**
 * 2. Syllabus Demonstration: Node.js Buffers
 * GET /api/demo/buffer-demo
 * Demonstrates Buffer.alloc(), Buffer.from(), byteLength, encoding conversions
 */
router.get('/buffer-demo', (req, res) => {
  const sampleText = 'TechMart Luxury E-Commerce Engine 2026';
  const utf8Buffer = Buffer.from(sampleText, 'utf8');
  const base64Encoded = utf8Buffer.toString('base64');
  const hexEncoded = utf8Buffer.toString('hex');
  const allocatedBuf = Buffer.alloc(16);
  allocatedBuf.write('SABLE', 'utf8');

  res.status(200).json({
    concept: 'Node.js Core Buffer Demonstration',
    originalText: sampleText,
    byteLength: utf8Buffer.length,
    characterLength: sampleText.length,
    hexRepresentation: hexEncoded,
    base64Representation: base64Encoded,
    preAllocatedBufferHex: allocatedBuf.toString('hex'),
    isBufferInstance: Buffer.isBuffer(utf8Buffer)
  });
});

/**
 * 3. Syllabus Demonstration: Node.js Crypto
 * GET /api/demo/crypto-demo
 * Demonstrates crypto.randomBytes(), crypto.randomUUID(), crypto.createHash()
 */
router.get('/crypto-demo', (req, res) => {
  const randomHex = crypto.randomBytes(16).toString('hex');
  const randomUuid = crypto.randomUUID ? crypto.randomUUID() : 'n/a';
  const sha256Hash = crypto.createHash('sha256').update('TechMart-Academic-Evaluation-2026').digest('hex');

  res.status(200).json({
    concept: 'Node.js Core Crypto Demonstration',
    secureRandomBytes: randomHex,
    secureUuidV4: randomUuid,
    sampleSha256Hash: sha256Hash
  });
});

module.exports = router;
