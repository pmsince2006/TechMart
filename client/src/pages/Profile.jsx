import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import api from '../services/api.js';

/**
 * TechMart — Protected Customer Profile & Account Dashboard
 * Displays customer account information, live order statistics,
 * and recent order activity fetched authoritatively from the backend.
 */
export default function Profile() {
  const { user, logout } = useAuth();
  const [recentOrders, setRecentOrders] = useState([]);
  const [totalOrders, setTotalOrders] = useState(0);
  const [loadingOrders, setLoadingOrders] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadOrderSummary() {
      try {
        const response = await api.get('/api/orders?page=1&limit=3');
        if (response && response.success && isMounted) {
          setRecentOrders(response.orders || []);
          setTotalOrders(response.total || 0);
        }
      } catch (err) {
        console.warn('Could not load profile order summary:', err.message);
      } finally {
        if (isMounted) {
          setLoadingOrders(false);
        }
      }
    }

    loadOrderSummary();

    return () => {
      isMounted = false;
    };
  }, []);

  const formatINR = (amt) => '₹' + Number(amt || 0).toLocaleString('en-IN');

  const formatDate = (isoString) => {
    if (!isoString) return '';
    return new Date(isoString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  return (
    <div className="container" style={{ padding: '3rem 2rem 5rem', maxWidth: '860px' }}>
      <div style={{
        backgroundColor: '#FFFFFF',
        border: '1px solid var(--color-border)',
        borderRadius: '8px',
        padding: '2.5rem',
        boxShadow: '0 4px 16px rgba(0,0,0,0.03)'
      }}>
        {/* Profile Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '2rem',
          borderBottom: '1px solid var(--color-border)',
          paddingBottom: '1.5rem',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <div>
            <span style={{
              fontSize: '0.75rem',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              padding: '0.2rem 0.6rem',
              backgroundColor: user?.role === 'admin' ? '#0F0F0F' : '#F0F0EE',
              color: user?.role === 'admin' ? '#FFFFFF' : '#141414',
              borderRadius: '3px'
            }}>
              {user?.role?.toUpperCase()} ACCOUNT
            </span>
            <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: '2rem', marginTop: '0.5rem', marginBottom: 0, color: '#0F0F0F' }}>
              {user?.name}
            </h1>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Link
              to="/orders"
              className="btn-auth"
              style={{ padding: '0.5rem 1rem', textDecoration: 'none', fontWeight: 600 }}
            >
              My Orders ({totalOrders})
            </Link>
            <button
              type="button"
              onClick={logout}
              className="btn-auth"
              style={{ cursor: 'pointer', padding: '0.5rem 1rem' }}
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Account Details & Order Statistics Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem', marginBottom: '2.5rem' }}>
          <div style={{ backgroundColor: 'var(--bg-subtle)', padding: '1.25rem', borderRadius: '6px' }}>
            <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.04em' }}>
              Email Address
            </div>
            <div style={{ fontSize: '0.95rem', fontWeight: 600, marginTop: '4px', wordBreak: 'break-all', color: '#0F0F0F' }}>
              {user?.email}
            </div>
          </div>

          <div style={{ backgroundColor: 'var(--bg-subtle)', padding: '1.25rem', borderRadius: '6px' }}>
            <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.04em' }}>
              Total Orders Placed
            </div>
            <div style={{ fontSize: '1.2rem', fontWeight: 700, marginTop: '4px', color: '#0F0F0F' }}>
              {loadingOrders ? '...' : totalOrders}
            </div>
          </div>

          <div style={{ backgroundColor: 'var(--bg-subtle)', padding: '1.25rem', borderRadius: '6px' }}>
            <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.04em' }}>
              Member Since
            </div>
            <div style={{ fontSize: '0.9rem', fontWeight: 600, marginTop: '4px', color: '#0F0F0F' }}>
              {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' }) : 'November 2026'}
            </div>
          </div>
        </div>

        {/* Recent Order Activity Section */}
        <div style={{
          backgroundColor: '#FAFAF9',
          border: '1px solid #E8E8E6',
          borderRadius: '8px',
          padding: '1.5rem',
          marginBottom: '2rem'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0, color: '#0F0F0F' }}>
              Recent Order Activity
            </h2>
            {totalOrders > 0 && (
              <Link to="/orders" style={{ fontSize: '0.85rem', fontWeight: 600, color: '#0F0F0F', textDecoration: 'none' }}>
                View All ({totalOrders}) &rarr;
              </Link>
            )}
          </div>

          {loadingOrders ? (
            <p style={{ fontSize: '0.85rem', color: '#666', margin: 0 }}>Checking order status...</p>
          ) : recentOrders.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '1.5rem 1rem' }}>
              <p style={{ color: '#666', fontSize: '0.9rem', margin: '0 0 1rem' }}>
                You have not placed any orders yet.
              </p>
              <Link
                to="/"
                className="add-to-cart-btn"
                style={{
                  display: 'inline-block',
                  textDecoration: 'none',
                  padding: '0.55rem 1.25rem',
                  fontSize: '0.85rem'
                }}
              >
                Browse Catalog
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {recentOrders.map((order) => (
                <div
                  key={order.orderId}
                  style={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E8E8E6',
                    borderRadius: '6px',
                    padding: '1rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.75rem'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <strong style={{ fontSize: '0.9rem', fontFamily: 'monospace', color: '#0F0F0F' }}>
                        {order.orderId}
                      </strong>
                      <span style={{
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        padding: '0.15rem 0.5rem',
                        borderRadius: '10px',
                        backgroundColor: '#DCFCE7',
                        color: '#15803D'
                      }}>
                        ● {order.orderStatus || 'Placed'}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.8rem', color: '#666', margin: '0.2rem 0 0' }}>
                      {formatDate(order.createdAt)} • {order.items?.length || 0} item(s) • Total: <strong>{formatINR(order.totalAmount)}</strong>
                    </p>
                  </div>
                  <Link
                    to={`/orders/${order.orderId}`}
                    className="btn-auth"
                    style={{
                      padding: '0.4rem 0.85rem',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      textDecoration: 'none'
                    }}
                  >
                    View Details &rarr;
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Separate Admin Console Section for Admins */}
        {user?.role === 'admin' && (
          <div style={{
            marginTop: '2rem',
            padding: '1.25rem',
            backgroundColor: '#F0F4FF',
            border: '1px solid #D0E0FF',
            borderRadius: '6px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem'
          }}>
            <div>
              <strong style={{ color: '#1E3A8A' }}>Administrative Management Console</strong>
              <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#3B82F6' }}>
                You have administrative access to manage product catalogues and system resources.
              </p>
            </div>
            <Link to="/admin" className="btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.8rem', textDecoration: 'none' }}>
              Open Admin Console &rarr;
            </Link>
          </div>
        )}

        {/* Back Link */}
        <div style={{ marginTop: '2.5rem', textAlign: 'center' }}>
          <Link to="/" style={{ fontSize: '0.9rem', textDecoration: 'underline', color: 'var(--text-main)' }}>
            &larr; Return to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
