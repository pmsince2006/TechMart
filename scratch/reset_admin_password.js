/**
 * TechMart — Safe Admin Password Reset Script
 * Resets the password of the existing administrator account (admin@techmart.in) to 'admin1234'.
 * 
 * Safety Guarantees:
 * - Uses existing environment configuration (no hardcoded credentials)
 * - Hashes password using bcryptjs with 10 salt rounds (identical to authService.js)
 * - Updates ONLY the passwordHash field of the matching document
 * - Does NOT create a duplicate account or touch any other fields or customer records
 * - Never prints the password hash, credentials, or connection URI to logs
 */

const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const config = require('../backend/config/environment');
const { connectDB, disconnectDB } = require('../backend/config/database');
const User = require('../backend/models/User');

const TARGET_EMAIL = 'admin@techmart.in';
const NEW_PASSWORD = 'admin1234';
const SALT_ROUNDS = 10;

async function resetAdminPassword() {
  console.log('[Password Reset] Connecting to database using existing environment configuration...');
  const conn = await connectDB();
  console.log(`[Password Reset] Connected to database: ${conn.name}`);

  // 1. Locate the existing administrator account
  const normalizedEmail = TARGET_EMAIL.trim().toLowerCase();
  const adminDoc = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!adminDoc) {
    throw new Error(`[Password Reset Error] Target administrator account '${normalizedEmail}' was not found in MongoDB.`);
  }

  if (adminDoc.role !== 'admin') {
    throw new Error(`[Password Reset Error] Target account '${normalizedEmail}' has role '${adminDoc.role}', expected 'admin'. Aborting.`);
  }

  console.log(`[Password Reset] Verified existing administrator account:`);
  console.log(`  customId: ${adminDoc.customId}`);
  console.log(`  name: ${adminDoc.name}`);
  console.log(`  email: ${adminDoc.email}`);
  console.log(`  role: ${adminDoc.role}`);
  console.log(`  wishlist items: ${adminDoc.wishlist ? adminDoc.wishlist.length : 0}`);

  // Preserve snapshot of metadata to confirm zero side effects
  const originalMetadata = {
    _id: adminDoc._id.toString(),
    customId: adminDoc.customId,
    name: adminDoc.name,
    email: adminDoc.email,
    role: adminDoc.role,
    wishlistCount: adminDoc.wishlist ? adminDoc.wishlist.length : 0
  };

  // 2. Generate bcrypt hash with exact salt rounds (10)
  console.log(`[Password Reset] Generating new bcrypt hash (10 salt rounds)...`);
  const newHash = await bcrypt.hash(NEW_PASSWORD, SALT_ROUNDS);

  // 3. Update ONLY the passwordHash field on the specific document
  console.log(`[Password Reset] Updating passwordHash field for document _id: ${adminDoc._id}...`);
  const updateResult = await User.updateOne(
    { _id: adminDoc._id, email: normalizedEmail },
    { $set: { passwordHash: newHash } }
  );

  if (updateResult.matchedCount !== 1 || updateResult.modifiedCount !== 1) {
    throw new Error(`[Password Reset Error] Expected to modify exactly 1 document, got matched: ${updateResult.matchedCount}, modified: ${updateResult.modifiedCount}`);
  }

  // 4. Verify the updated document in MongoDB
  const verifiedDoc = await User.findById(adminDoc._id).select('+passwordHash');
  if (!verifiedDoc) {
    throw new Error('[Password Reset Error] Failed to reload updated administrator document.');
  }

  // Verify password matches candidate
  const isMatch = await verifiedDoc.verifyPassword(NEW_PASSWORD);
  const isWrongRejected = !(await verifiedDoc.verifyPassword('invalid_wrong_password'));

  if (!isMatch || !isWrongRejected) {
    throw new Error('[Password Reset Error] Password verification assertion failed against newly saved hash.');
  }

  // Verify non-target fields were not modified
  if (
    verifiedDoc.customId !== originalMetadata.customId ||
    verifiedDoc.name !== originalMetadata.name ||
    verifiedDoc.email !== originalMetadata.email ||
    verifiedDoc.role !== originalMetadata.role
  ) {
    throw new Error('[Password Reset Error] Metadata mismatch detected after update! Aborting.');
  }

  console.log('[Password Reset] MongoDB verification passed:');
  console.log('  New password successfully verified: YES');
  console.log('  Wrong password rejected: YES');
  console.log(`  Role preserved as 'admin': YES (${verifiedDoc.role})`);
  console.log('  customId and metadata preserved: YES');

  // 5. Also synchronize backend/data/users.json if the admin exists there
  try {
    const usersJsonPath = config.paths.usersFile;
    if (fs.existsSync(usersJsonPath)) {
      const raw = fs.readFileSync(usersJsonPath, 'utf8');
      const usersList = JSON.parse(raw);
      const jsonAdmin = usersList.find((u) => u.email.toLowerCase() === normalizedEmail);
      if (jsonAdmin) {
        jsonAdmin.passwordHash = newHash;
        jsonAdmin.updatedAt = new Date().toISOString();
        fs.writeFileSync(usersJsonPath, JSON.stringify(usersList, null, 2) + '\n', 'utf8');
        console.log('[Password Reset] Synchronized password hash to backup file backend/data/users.json');
      }
    }
  } catch (jsonErr) {
    console.warn('[Password Reset Warning] Could not sync to users.json (non-fatal):', jsonErr.message);
  }

  await disconnectDB();
  console.log('[Password Reset] Database disconnected cleanly. Password reset successfully completed.');
}

resetAdminPassword().catch((err) => {
  console.error('[Password Reset Fatal Error]', err.message);
  process.exit(1);
});
