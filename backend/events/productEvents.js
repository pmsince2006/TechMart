/**
 * TechMart — Product Events Architecture
 * Demonstrates Syllabus: Node.js Core 'events' module & EventEmitter
 * 
 * Emits decoupled business events for product catalog mutations,
 * audit logging, and inventory notifications.
 */

const { EventEmitter } = require('events');

class ProductEventEmitter extends EventEmitter {}

const productEvents = new ProductEventEmitter();

// Event Listener 1: Product Created Audit Log
productEvents.on('productCreated', (data) => {
  try {
    const timestamp = data.timestamp || new Date().toISOString();
    console.log(`[Event: productCreated] Product '${data.name}' (ID: ${data.id}) created by Admin '${data.adminEmail || 'admin'}' at ${timestamp}`);
  } catch (err) {
    console.error('[Event Error] productCreated listener error:', err.message);
  }
});

// Event Listener 2: Product Updated Audit Log
productEvents.on('productUpdated', (data) => {
  try {
    const timestamp = data.timestamp || new Date().toISOString();
    console.log(`[Event: productUpdated] Product ID: ${data.id} updated at ${timestamp}`);
  } catch (err) {
    console.error('[Event Error] productUpdated listener error:', err.message);
  }
});

// Event Listener 3: Product Deleted Audit Log
productEvents.on('productDeleted', (data) => {
  try {
    const timestamp = data.timestamp || new Date().toISOString();
    console.log(`[Event: productDeleted] Product ID: ${data.id} deleted at ${timestamp}`);
  } catch (err) {
    console.error('[Event Error] productDeleted listener error:', err.message);
  }
});

// Event Listener 4: Product Image Uploaded
productEvents.on('productImageUploaded', (data) => {
  try {
    const timestamp = data.timestamp || new Date().toISOString();
    console.log(`[Event: productImageUploaded] New image attached to Product ID: ${data.id} (${data.imageUrl}) at ${timestamp}`);
  } catch (err) {
    console.error('[Event Error] productImageUploaded listener error:', err.message);
  }
});

// Event Listener 5: Error listener to prevent unhandled crash
productEvents.on('error', (err) => {
  console.error('[ProductEvents Error]', err.message);
});

module.exports = productEvents;
