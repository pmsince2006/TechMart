/**
 * TechMart — Authentication Event Architecture
 * Syllabus demonstration: Node.js Core 'events' module & EventEmitter
 * 
 * Decouples core business events (such as user registration and audit logging)
 * from direct HTTP response generation.
 */

const { EventEmitter } = require('events');

class AuthEventEmitter extends EventEmitter {}

const authEvents = new AuthEventEmitter();

// Event Listener 1: User Registration Audit Logging
authEvents.on('userRegistered', (data) => {
  try {
    const timestamp = data.timestamp || new Date().toISOString();
    console.log(`[Event: userRegistered] New account created — User ID: ${data.userId} at ${timestamp}`);
    // Notice: Never log passwords, password hashes, or sensitive tokens!
  } catch (err) {
    console.error('[Event Error] userRegistered listener failure:', err.message);
  }
});

// Event Listener 2: User Login Audit Logging
authEvents.on('userLoggedIn', (data) => {
  try {
    const timestamp = data.timestamp || new Date().toISOString();
    console.log(`[Event: userLoggedIn] User authenticated — User ID: ${data.userId} at ${timestamp}`);
  } catch (err) {
    console.error('[Event Error] userLoggedIn listener failure:', err.message);
  }
});

// Event Listener 3: Error Listener to avoid unhandled error crash
authEvents.on('error', (err) => {
  console.error('[AuthEvents Error]', err.message);
});

module.exports = authEvents;
