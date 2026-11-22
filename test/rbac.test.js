/**
 * TechMart Test Suite — Role-Based Access Control (RBAC) Tests
 * Demonstrates: Customer vs Admin Privilege Separation, 401 vs 403 Status Codes
 */

const { request } = require('./helpers');
const { createUser, generateToken } = require('../backend/services/authService');

async function runRBACTests(assert) {
  console.log('\n--- 2. Testing Role-Based Authorization (RBAC) ---');

  // 2.1 Seed admin user in test fixture
  const adminUser = await createUser({
    name: 'Admin Tester',
    email: 'admin.test@techmart.in',
    password: 'AdminPassword123!',
    role: 'admin'
  });
  const adminToken = generateToken(adminUser);
  const adminCookie = `techmart_token=${adminToken}`;

  // 2.2 Customer user
  const customerUser = await createUser({
    name: 'Customer Tester',
    email: 'customer.test@techmart.in',
    password: 'CustomerPassword123!',
    role: 'customer'
  });
  const customerToken = generateToken(customerUser);
  const customerCookie = `techmart_token=${customerToken}`;

  // Test product payload
  const sampleProduct = {
    name: 'RBAC Test Headphones',
    price: 9999,
    category: 'Electronics',
    description: 'Testing role permission barriers'
  };

  // 2.3 Unauthenticated visitor tries to create product -> 401 Unauthorized
  const unauthRes = await request({ path: '/api/products', method: 'POST' }, sampleProduct);
  assert(unauthRes.statusCode === 401, 'Unauthenticated user cannot create product (401 Unauthorized)');

  // 2.4 Authenticated Customer tries to create product -> 403 Forbidden
  const customerRes = await request({
    path: '/api/products',
    method: 'POST',
    headers: { Cookie: customerCookie }
  }, sampleProduct);
  assert(customerRes.statusCode === 403, 'Customer role is forbidden from creating products (403 Forbidden)');
  assert(customerRes.body.message.includes('Insufficient privileges') || customerRes.body.message.includes('Forbidden'), '403 response includes descriptive authorization denial');

  // 2.5 Authenticated Admin creates product -> 201 Created
  const adminRes = await request({
    path: '/api/products',
    method: 'POST',
    headers: { Cookie: adminCookie }
  }, sampleProduct);
  assert(adminRes.statusCode === 201 && adminRes.body.success === true, 'Admin role successfully creates product (201 Created)');
  const createdId = adminRes.body.product.id;

  // 2.6 Customer tries to delete product -> 403 Forbidden
  const custDelRes = await request({
    path: `/api/products/${createdId}`,
    method: 'DELETE',
    headers: { Cookie: customerCookie }
  });
  assert(custDelRes.statusCode === 403, 'Customer role is forbidden from deleting products (403 Forbidden)');

  // 2.7 Admin deletes product -> 200 OK
  const adminDelRes = await request({
    path: `/api/products/${createdId}`,
    method: 'DELETE',
    headers: { Cookie: adminCookie }
  });
  assert(adminDelRes.statusCode === 200 && adminDelRes.body.success === true, 'Admin role successfully deletes product (200 OK)');

  return { adminCookie, customerCookie };
}

module.exports = runRBACTests;
