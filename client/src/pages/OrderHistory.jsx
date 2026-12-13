import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api.js';

/**
 * TechMart — Customer Order History Page
 * Displays paginated historical orders with authoritative snapshot items,
 * status badges, financial totals, and direct links to individual order receipts.
 */
export default function OrderHistory() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalOrders, setTotalOrders] = useState(0);

  const limit = 5;

  const fetchOrders = async (targetPage = 1) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get(`/api/orders?page=${targetPage}&limit=${limit}`);
      if (response && response.success) {
        setOrders(response.orders || []);
        setPage(response.page || targetPage);
        setTotalPages(response.totalPages || 1);
        setTotalOrders(response.total || 0);
      } else {
        throw new Error(response.message || 'Failed to load order history.');
      }
    } catch (err) {
      setError(err.message || 'Could not fetch your orders. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders(page);
  }, [page]);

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
    <div className="catalog-container" style={{ padding: '2.5rem 1.5rem 5rem', maxWidth: '960px', margin: '0 auto' }}>
      {/* Page Header */}
      <div style={{ marginBottom: '2rem', borderBottom: '1px solid #E8E8E6', paddingBottom: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: '2rem', margin: '0 0 0.35rem', color: '#0F0F0F' }}>
              My Orders
            </h1>
            <p style={{ color: '#666', fontSize: '0.9rem', margin: 0 }}>
              Track shipments, review past receipts, and view immutable item snapshots.
            </p>
          </div>
          {!loading && !error && (
            <span style={{
              fontSize: '0.85rem',
              fontWeight: 600,
              padding: '0.35rem 0.75rem',
              backgroundColor: '#F0F0EE',
              borderRadius: '20px',
              color: '#333'
            }}>
              {totalOrders} {totalOrders === 1 ? 'Order' : 'Orders'} Placed
            </span>
          )}
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
          <div style={{
            display: 'inline-block',
            width: '36px',
            height: '36px',
            border: '3px solid #E8E8E6',
            borderTopColor: '#0F0F0F',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite'
          }} />
          <p style={{ color: '#666', marginTop: '1rem', fontSize: '0.9rem' }}>Loading your orders...</p>
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div style={{
          backgroundColor: '#FEF2F2',
          border: '1px solid #FCA5A5',
          borderRadius: '8px',
          padding: '2rem',
          textAlign: 'center',
          color: '#991B1B',
          margin: '2rem 0'
        }}>
          <p style={{ fontWeight: 600, fontSize: '1rem', margin: '0 0 1rem' }}>{error}</p>
          <button
            type="button"
            onClick={() => fetchOrders(page)}
            className="btn-primary"
            style={{ padding: '0.55rem 1.25rem', fontSize: '0.85rem' }}
          >
            Retry Loading
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && orders.length === 0 && (
        <div style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E8E8E6',
          borderRadius: '8px',
          padding: '4rem 2rem',
          textAlign: 'center',
          maxWidth: '540px',
          margin: '2rem auto'
        }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📦</div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 700, margin: '0 0 0.5rem', color: '#0F0F0F' }}>
            No Orders Yet
          </h2>
          <p style={{ color: '#666', fontSize: '0.9rem', lineHeight: 1.5, margin: '0 0 1.75rem' }}>
            You haven't placed any orders with TechMart yet. Explore our curated tech and minimalist lifestyle essentials to get started.
          </p>
          <Link
            to="/"
            className="add-to-cart-btn"
            style={{
              display: 'inline-block',
              textDecoration: 'none',
              padding: '0.75rem 1.75rem',
              fontSize: '0.9rem',
              fontWeight: 600
            }}
          >
            Explore Catalog
          </Link>
        </div>
      )}

      {/* Orders List */}
      {!loading && !error && orders.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {orders.map((order) => (
            <div
              key={order.orderId}
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #E8E8E6',
                borderRadius: '8px',
                overflow: 'hidden',
                boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
              }}
            >
              {/* Order Card Header */}
              <div style={{
                backgroundColor: '#F9F9F8',
                padding: '1rem 1.25rem',
                borderBottom: '1px solid #E8E8E6',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.75rem'
              }}>
                <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <div>
                    <span style={{ fontSize: '0.7rem', color: '#777', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Order Placed
                    </span>
                    <p style={{ fontSize: '0.85rem', fontWeight: 600, margin: '0.15rem 0 0', color: '#111' }}>
                      {formatDate(order.createdAt)}
                    </p>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.7rem', color: '#777', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Order Number
                    </span>
                    <p style={{ fontSize: '0.85rem', fontWeight: 600, fontFamily: 'monospace', margin: '0.15rem 0 0', color: '#111' }}>
                      {order.orderId}
                    </p>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.7rem', color: '#777', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Total Amount
                    </span>
                    <p style={{ fontSize: '0.85rem', fontWeight: 700, margin: '0.15rem 0 0', color: '#0F0F0F' }}>
                      {formatINR(order.totalAmount)}
                    </p>
                  </div>
                </div>

                {/* Status Badges */}
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <span style={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    padding: '0.2rem 0.6rem',
                    borderRadius: '12px',
                    backgroundColor: order.orderStatus === 'cancelled' ? '#FEE2E2' : '#DCFCE7',
                    color: order.orderStatus === 'cancelled' ? '#991B1B' : '#15803D',
                    textTransform: 'capitalize'
                  }}>
                    ● {(order.orderStatus || 'placed').replace('_', ' ')}
                  </span>
                  <span style={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    padding: '0.2rem 0.6rem',
                    borderRadius: '12px',
                    backgroundColor: order.paymentStatus === 'paid'
                      ? '#DCFCE7'
                      : order.paymentStatus === 'failed'
                        ? '#FEE2E2'
                        : order.paymentStatus === 'refunded'
                          ? '#DBEAFE'
                          : '#FEF3C7',
                    color: order.paymentStatus === 'paid'
                      ? '#15803D'
                      : order.paymentStatus === 'failed'
                        ? '#991B1B'
                        : order.paymentStatus === 'refunded'
                          ? '#1E40AF'
                          : '#92400E',
                    textTransform: 'capitalize'
                  }}>
                    {order.paymentProvider === 'razorpay' ? 'Razorpay' : 'COD'} • {(order.paymentStatus || 'awaiting_payment').replace('_', ' ')}
                  </span>
                  {order.warehouseAllocation?.city && (
                    <span style={{
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      padding: '0.2rem 0.6rem',
                      borderRadius: '12px',
                      backgroundColor: '#F3F4F6',
                      color: '#374151'
                    }}>
                      Hub: {order.warehouseAllocation.city}
                    </span>
                  )}
                </div>
              </div>

              {/* Order Card Body: Items Preview & Financials */}
              <div style={{ padding: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.25rem' }}>
                <div style={{ flex: 1, minWidth: '240px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {order.items?.slice(0, 3).map((item, idx) => (
                      <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                        {item.image && (
                          <img
                            src={item.image}
                            alt={item.productName}
                            style={{ width: '42px', height: '42px', objectFit: 'contain', backgroundColor: '#F9F9F8', borderRadius: '4px', border: '1px solid #E8E8E6' }}
                          />
                        )}
                        <div>
                          <p style={{ fontSize: '0.85rem', fontWeight: 600, margin: '0 0 0.15rem', color: '#0F0F0F' }}>
                            {item.productName}
                          </p>
                          <span style={{ fontSize: '0.75rem', color: '#666' }}>
                            Qty: {item.quantity} {item.size && <span>• Size: {item.size}</span>} • {formatINR(item.unitPrice)}
                          </span>
                        </div>
                      </div>
                    ))}
                    {order.items?.length > 3 && (
                      <span style={{ fontSize: '0.75rem', color: '#777', fontStyle: 'italic' }}>
                        +{order.items.length - 3} more item(s)...
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions & Summary */}
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-end',
                  gap: '0.75rem',
                  borderLeft: '1px solid #F0F0EE',
                  paddingLeft: '1.5rem'
                }}>
                  <div style={{ textAlign: 'right', fontSize: '0.8rem', color: '#666' }}>
                    <div>Subtotal: <strong>{formatINR(order.subtotal)}</strong></div>
                    <div>Delivery: <strong style={{ color: order.shippingCharge === 0 ? '#15803D' : '#111' }}>{order.shippingCharge === 0 ? 'FREE' : formatINR(order.shippingCharge)}</strong></div>
                    {order.warehouseAllocation?.estimatedDeliveryWindow && (
                      <div style={{ fontSize: '0.74rem', color: '#166534', marginTop: '0.2rem' }}>
                        {order.warehouseAllocation.estimatedDeliveryWindow}
                      </div>
                    )}
                  </div>
                  <Link
                    to={`/orders/${order.orderId}`}
                    className="btn-auth"
                    style={{
                      padding: '0.5rem 1rem',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      backgroundColor: '#0F0F0F',
                      color: '#FFFFFF',
                      textDecoration: 'none'
                    }}
                  >
                    View Details &rarr;
                  </Link>
                </div>
              </div>
            </div>
          ))}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem', marginTop: '1.5rem' }}>
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="btn-auth"
                style={{
                  padding: '0.45rem 1rem',
                  fontSize: '0.85rem',
                  cursor: page <= 1 ? 'not-allowed' : 'pointer',
                  opacity: page <= 1 ? 0.5 : 1
                }}
              >
                &larr; Previous
              </button>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#333' }}>
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="btn-auth"
                style={{
                  padding: '0.45rem 1rem',
                  fontSize: '0.85rem',
                  cursor: page >= totalPages ? 'not-allowed' : 'pointer',
                  opacity: page >= totalPages ? 0.5 : 1
                }}
              >
                Next &rarr;
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
