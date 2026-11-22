/**
 * TechMart — Safe Admin Seeding & Promotion CLI Utility
 * Demonstrates: Role-Based Authorization Setup, CLI Scripting, Non-destructive data migration
 * 
 * Usage:
 *   1. Seed default admin:
 *      node backend/utils/seedAdmin.js
 *   2. Promote existing user to admin:
 *      node backend/utils/seedAdmin.js user@example.com
 */

const bcrypt = require('bcryptjs');
const config = require('../config/environment');
const { readJsonFile, writeJsonFile } = require('../utils/fileUtils');

async function seedAdmin() {
  const targetEmail = process.argv[2] ? process.argv[2].trim().toLowerCase() : null;
  const users = await readJsonFile(config.paths.usersFile, []);

  if (targetEmail) {
    // Mode 1: Promote existing user to admin
    const user = users.find(u => u.email.toLowerCase() === targetEmail);
    if (!user) {
      console.error(`[Error] User with email '${targetEmail}' was not found in ${config.paths.usersFile}.`);
      process.exit(1);
    }

    user.role = 'admin';
    user.updatedAt = new Date().toISOString();
    await writeJsonFile(config.paths.usersFile, users);

    console.log('\n======================================================');
    console.log('  TechMart User Promotion Successful');
    console.log(`  Name: ${user.name}`);
    console.log(`  Email: ${user.email}`);
    console.log('  New Role: admin');
    console.log('======================================================\n');
    return;
  }

  // Mode 2: Seed default configured admin
  const adminEmail = config.adminSeed.email;
  const existingAdmin = users.find(u => u.email.toLowerCase() === adminEmail);

  if (existingAdmin) {
    if (existingAdmin.role !== 'admin') {
      existingAdmin.role = 'admin';
      await writeJsonFile(config.paths.usersFile, users);
      console.log(`[Notice] Existing account '${adminEmail}' has been promoted to 'admin'.`);
    } else {
      console.log(`[Info] Admin account '${adminEmail}' already exists with role 'admin'.`);
    }
  } else {
    // Create new admin account
    const passwordHash = await bcrypt.hash(config.adminSeed.password, 10);
    const newAdmin = {
      id: 'usr_admin_' + Date.now().toString(36),
      name: config.adminSeed.name,
      email: adminEmail,
      role: 'admin',
      passwordHash,
      createdAt: new Date().toISOString()
    };

    users.push(newAdmin);
    await writeJsonFile(config.paths.usersFile, users);

    console.log('\n======================================================');
    console.log('  TechMart Default Admin Account Created');
    console.log(`  Name: ${newAdmin.name}`);
    console.log(`  Email: ${newAdmin.email}`);
    console.log('  Role: admin');
    console.log(`  Default Password: ${config.adminSeed.password}`);
    console.log('  (Configurable via .env ADMIN_PASSWORD)');
    console.log('======================================================\n');
  }
}

// Execute if run from command line
if (require.main === module) {
  seedAdmin()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Error] Seed admin failed:', err);
      process.exit(1);
    });
}

module.exports = seedAdmin;
