import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import api from '../services/api.js';
import AdminProductsTab from '../components/admin/AdminProductsTab.jsx';
import AdminWarehousesTab from '../components/admin/AdminWarehousesTab.jsx';
import AdminOrdersTab from '../components/admin/AdminOrdersTab.jsx';
import AdminCustomersTab from '../components/admin/AdminCustomersTab.jsx';

/**
 * TechMart — Protected Admin Dashboard View
 * Data-driven Administration Console supporting:
 * - Overview metrics from MongoDB Atlas aggregations
 * - Complete Product CRUD & Multer Image Upload
 * - Warehouse CRUD, Stock Matrix & Reservations
 * - Order Management & Verified Razorpay Refunds
 * - Sanitized Customer Accounts & Order History
 */
export default function AdminDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'products' | 'warehouses' | 'orders' | 'customers'
  const [overview, setOverview] = useState({ metrics: null, recentOrders: [], loading: true, error: null });

  const loadOverview = useCallback(async () => {
    setOverview((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await api.get('/api/admin/overview');
      if (res && res.success) {
        setOverview({
          metrics: res.metrics,
          recentOrders: res.recentOrders || [],
          loading: false,
          error: null
        });
      }
    } catch (err) {
      setOverview((prev) => ({
        ...prev,
        loading: false,
        error: err.message || 'Unable to load dashboard metrics.'
      }));
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'overview') {
      loadOverview();
    }
  }, [activeTab, loadOverview]);

  const formatINR = (amt) => '₹' + Number(amt || 0).toLocaleString('en-IN');
  const m = overview.metrics;

  return (
    <div className="container" style={{ padding: '3rem 2rem', maxWidth: '1160px' }}>
      <div style={{
        backgroundColor: '#FFFFFF',
        border: '1px solid var(--color-border)',
        borderRadius: '6px',
        padding: '2.5rem',
        boxShadow: '0 4px 16px rgba(0,0,0,0.03)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <span style={{
              fontSize: '0.75rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              padding: '0.2rem 0.6rem',
              backgroundColor: '#0F0F0F',
              color: '#FFFFFF',
              borderRadius: '3px'
            }}>
              RBAC Protected: Administrator
            </span>
            <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: '2.2rem', marginTop: '0.5rem', marginBottom: 0 }}>
              Administration Console
            </h1>
          </div>
          <div style={{ textAlign: 'right', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Signed in as <strong>{user?.name}</strong>
          </div>
        </div>

        {/* Workspace Tab Navigation */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem', borderBottom: '1px solid #E8E8E6', paddingBottom: '1rem', flexWrap: 'wrap' }}>
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'products', label: 'Products CRUD' },
            { id: 'warehouses', label: 'Warehouses & Inventory' },
            { id: 'orders', label: 'Orders & Payments' },
            { id: 'customers', label: 'Customers' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className="btn-auth"
              style={{
                padding: '0.5rem 1.15rem',
                fontSize: '0.85rem',
                fontWeight: 600,
                backgroundColor: activeTab === tab.id ? '#0F0F0F' : '#FFFFFF',
                color: activeTab === tab.id ? '#FFFFFF' : '#0F0F0F',
                border: '1px solid #0F0F0F'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'overview' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.3rem', margin: 0 }}>
                Live Storefront & Operations Metrics
              </h3>
              <button type="button" onClick={loadOverview} className="btn-auth" style={{ padding: '0.35rem 0.85rem', fontSize: '0.8rem' }}>
                Refresh Metrics
              </button>
            </div>

            {overview.error && (
              <div style={{ padding: '0.85rem 1rem', backgroundColor: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '6px', color: '#991B1B', fontSize: '0.88rem', marginBottom: '1.5rem' }}>
                {overview.error}
              </div>
            )}

            {overview.loading ? (
              <p style={{ color: '#666', padding: '1.5rem 0' }}>Loading live MongoDB metrics...</p>
            ) : m && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
                  <div style={{ backgroundColor: 'var(--bg-subtle)', padding: '1.15rem', borderRadius: '4px' }}>
                    <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Active Products</div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 700, marginTop: '0.2rem' }}>{m.totalProducts}</div>
                    <div style={{ fontSize: '0.72rem', color: '#555' }}>
                      {m.totalMainProducts} main · {m.totalClothingProducts} clothing
                    </div>
                  </div>

                  <div style={{ backgroundColor: 'var(--bg-subtle)', padding: '1.15rem', borderRadius: '4px' }}>
                    <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Total Orders</div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 700, marginTop: '0.2rem' }}>{m.totalOrders}</div>
                    <div style={{ fontSize: '0.72rem', color: '#555' }}>
                      {m.pendingOrders} active/pending
                    </div>
                  </div>

                  <div style={{ backgroundColor: 'var(--bg-subtle)', padding: '1.15rem', borderRadius: '4px' }}>
                    <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Paid / Cancelled</div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 700, marginTop: '0.2rem', color: '#166534' }}>{m.paidOrders}</div>
                    <div style={{ fontSize: '0.72rem', color: '#991B1B' }}>
                      {m.cancelledOrders} cancelled orders
                    </div>
                  </div>

                  <div style={{ backgroundColor: 'var(--bg-subtle)', padding: '1.15rem', borderRadius: '4px' }}>
                    <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Customers</div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 700, marginTop: '0.2rem' }}>{m.totalCustomers}</div>
                    <div style={{ fontSize: '0.72rem', color: '#555' }}>Registered accounts</div>
                  </div>

                  <div style={{ backgroundColor: 'var(--bg-subtle)', padding: '1.15rem', borderRadius: '4px' }}>
                    <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Warehouses</div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 700, marginTop: '0.2rem' }}>{m.totalWarehouses}</div>
                    <div style={{ fontSize: '0.72rem', color: '#166534' }}>
                      {m.activeWarehouses} active · {m.activeReservations} rsv
                    </div>
                  </div>

                  <div style={{ backgroundColor: 'var(--bg-subtle)', padding: '1.15rem', borderRadius: '4px' }}>
                    <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Stock Alerts</div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 700, marginTop: '0.2rem', color: m.outOfStockCount > 0 ? '#991B1B' : '#0F0F0F' }}>
                      {m.lowStockCount} / {m.outOfStockCount}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#555' }}>
                      Low / Out{m.unconfiguredStockCount > 0 ? ` · ${m.unconfiguredStockCount} global` : ''}
                    </div>
                  </div>
                </div>

                {/* Recent Orders Snapshot */}
                <h4 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.15rem', marginBottom: '0.75rem' }}>
                  Recent Orders ({overview.recentOrders.length})
                </h4>
                {overview.recentOrders.length === 0 ? (
                  <p style={{ color: '#666', fontSize: '0.85rem' }}>No orders recorded yet.</p>
                ) : (
                  <div style={{ overflowX: 'auto', border: '1px solid #E8E8E6', borderRadius: '6px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                      <thead>
                        <tr style={{ backgroundColor: '#F9F9F8', borderBottom: '1px solid #E8E8E6', textAlign: 'left' }}>
                          <th style={{ padding: '0.6rem 0.75rem' }}>Order ID</th>
                          <th style={{ padding: '0.6rem 0.75rem' }}>Customer</th>
                          <th style={{ padding: '0.6rem 0.75rem' }}>Total</th>
                          <th style={{ padding: '0.6rem 0.75rem' }}>Payment</th>
                          <th style={{ padding: '0.6rem 0.75rem' }}>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {overview.recentOrders.map((ord) => (
                          <tr key={ord.orderId} style={{ borderBottom: '1px solid #F0F0EE' }}>
                            <td style={{ padding: '0.55rem 0.75rem', fontFamily: 'monospace' }}>
                              <Link to={`/orders/${ord.orderId}`}>{ord.orderId}</Link>
                            </td>
                            <td style={{ padding: '0.55rem 0.75rem' }}>{ord.shippingAddress?.fullName}</td>
                            <td style={{ padding: '0.55rem 0.75rem', fontWeight: 700 }}>{formatINR(ord.totalAmount)}</td>
                            <td style={{ padding: '0.55rem 0.75rem', textTransform: 'capitalize' }}>
                              {ord.paymentProvider || 'cod'} • {(ord.paymentStatus || '').replace('_', ' ')}
                            </td>
                            <td style={{ padding: '0.55rem 0.75rem', textTransform: 'capitalize', fontWeight: 600 }}>
                              {(ord.orderStatus || '').replace('_', ' ')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </>
        )}

        {activeTab === 'products' && <AdminProductsTab />}
        {activeTab === 'warehouses' && <AdminWarehousesTab />}
        {activeTab === 'orders' && <AdminOrdersTab />}
        {activeTab === 'customers' && <AdminCustomersTab />}

        <div style={{ textAlign: 'center', marginTop: '2.5rem', borderTop: '1px solid #F0F0EE', paddingTop: '1.5rem' }}>
          <Link to="/" style={{ fontSize: '0.9rem', textDecoration: 'underline', color: 'var(--text-main)' }}>
            &larr; Return to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
