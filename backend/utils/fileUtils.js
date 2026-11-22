/**
 * TechMart — Atomic File Utilities
 * Demonstrates Syllabus: File System (fs), Streams, Buffers, Concurrency Mutex
 */

const fs = require('fs').promises;
const fsSync = require('fs');
const path = require('path');

// Mutex queues keyed by file path to prevent concurrent file race conditions
const writeQueues = new Map();

/**
 * Ensures write operations to a specific file path are strictly sequential
 * @param {string} filePath 
 * @param {Function} operation 
 * @returns {Promise<any>}
 */
function synchronizedWrite(filePath, operation) {
  const currentQueue = writeQueues.get(filePath) || Promise.resolve();
  const nextQueue = currentQueue.then(operation).catch(err => {
    console.error(`[File Storage Error] Synchronized write failed for ${filePath}:`, err.message);
    throw err;
  });
  writeQueues.set(filePath, nextQueue);
  return nextQueue;
}

/**
 * Safely reads and parses a JSON file. Returns defaultVal if file does not exist.
 * @param {string} filePath 
 * @param {any} defaultVal 
 * @returns {Promise<any>}
 */
async function readJsonFile(filePath, defaultVal = []) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const trimmed = raw.trim();
    if (!trimmed) return defaultVal;
    return JSON.parse(trimmed);
  } catch (err) {
    if (err.code === 'ENOENT') {
      // File does not exist yet; initialize with default value
      await writeJsonFile(filePath, defaultVal);
      return defaultVal;
    }
    console.error(`[File Read Error] Failed to read ${filePath}:`, err.message);
    throw new Error(`Data read failure: ${path.basename(filePath)}`);
  }
}

/**
 * Atomically writes data to a JSON file using a .tmp file and rename.
 * This guarantees that even if a server process crashes mid-write,
 * the original file is never corrupted or left in a partial state.
 * @param {string} filePath 
 * @param {any} data 
 * @returns {Promise<void>}
 */
async function writeJsonFile(filePath, data) {
  return synchronizedWrite(filePath, async () => {
    const dir = path.dirname(filePath);
    if (!fsSync.existsSync(dir)) {
      await fs.mkdir(dir, { recursive: true });
    }
    const tempFile = `${filePath}.tmp.${Date.now()}.${Math.random().toString(36).substring(2, 6)}`;
    const jsonString = JSON.stringify(data, null, 2) + '\n';
    await fs.writeFile(tempFile, jsonString, 'utf8');
    await fs.rename(tempFile, filePath);
  });
}

module.exports = {
  synchronizedWrite,
  readJsonFile,
  writeJsonFile
};
