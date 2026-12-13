import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api.js';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.getElementById('razorpay-checkout-sdk');
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.id = 'razorpay-checkout-sdk';
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function getPaymentBadge(order) {
  const status = order?.paymentStatus || 'awaiting_payment';
  const methodLabel = order?.paymentProvider === 'razorpay' ? 'Razorpay Online' : 'Pay on Delivery';
  switch (status) {
    case 'paid':
      return { text: `${methodLabel} (Paid)`, bg: '#DCFCE7', color: '#15803D' };
    case 'pending':
      return { text: `${methodLabel} (Pending)`, bg: '#FEF3C7', color: '#92400E' };
    case 'failed':
      return { text: `${methodLabel} (Failed)`, bg: '#FEE2E2', color: '#991B1B' };
    case 'refunded':
      return { text: `${methodLabel} (Refunded)`, bg: '#DBEAFE', color: '#1E40AF' };
    case 'awaiting_payment':
    default:
      return { text: `${methodLabel} (Awaiting Payment)`, bg: '#FEF3C7', color: '#92400E' };
  }
}

/**
 * TechMart — Individual Order Details Page
 * Renders immutable purchase snapshots, authoritative delivery details,
 * warehouse allocation & delivery window, payment status & retry/refresh actions.
 */
export default function OrderDetails() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isNotFound, setIsNotFound] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchOrderDetails = async () => {
    setLoading(true);
    setError(null);
    setIsNotFound(false);

    try {
      const response = await api.get(`/api/orders/${id}`);
      if (response && response.success && response.order) {
        setOrder(response.order);
      } else {
        throw new Error(response.message || 'Order could not be found.');
      }
    } catch (err) {
      if (err.status === 404 || err.statusCode === 404 || (err.message && err.message.toLowerCase().includes('not found'))) {
        setIsNotFound(true);
      } else {
        setError(err.message || 'Failed to load order details.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchOrderDetails();
    }
  }, [id]);

  const handleRefreshPaymentStatus = async () => {
    if (!order || actionLoading) return;
    setActionLoading(true);
    setPaymentMessage(null);
    try {
      const res = await api.get(`/api/payments/${order.orderId}/status`);
      if (res && res.success && res.payment) {
        await fetchOrderDetails();
        setPaymentMessage({
          type: res.payment.paymentStatus === 'paid' ? 'success' : 'info',
          text: `Payment status refreshed: ${res.payment.paymentStatus.toUpperCase()}`
        });
      }
    } catch (err) {
      setPaymentMessage({ type: 'error', text: err.message || 'Could not refresh payment status.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleRetryPayment = async () => {
    if (!order || actionLoading) return;
    setActionLoading(true);
    setPaymentMessage(null);
    try {
      const res = await api.post('/api/payments/create-order', { orderId: order.orderId });
      if (res && res.alreadyPaid && res.order) {
        setOrder(res.order);
        setPaymentMessage({ type: 'success', text: 'Order payment is already verified!' });
        return;
      }

      const sdkLoaded = await loadRazorpayScript();
      if (!sdkLoaded || !window.Razorpay) {
        throw new Error('Unable to load Razorpay Checkout SDK.');
      }

      const rzp = new window.Razorpay({
        key: res.keyId,
        amount: res.amount,
        currency: res.currency || 'INR',
        name: 'TechMart',
        description: `Retry Payment for #${order.orderId}`,
        order_id: res.razorpayOrderId,
        theme: { color: '#0F0F0F' },
        handler: async (rzpRes) => {
          try {
            const verify = await api.post('/api/payments/verify', {
              orderId: order.orderId,
              razorpay_order_id: rzpRes.razorpay_order_id,
              razorpay_payment_id: rzpRes.razorpay_payment_id,
              razorpay_signature: rzpRes.razorpay_signature
            });
            if (verify && verify.order) {
              setOrder(verify.order);
              setPaymentMessage({ type: 'success', text: 'Payment verified and order confirmed!' });
            }
          } catch (vErr) {
            setPaymentMessage({ type: 'error', text: vErr.message || 'Verification failed.' });
            await fetchOrderDetails();
          }
        }
      });

      rzp.on('payment.failed', async (failResp) => {
        const desc = failResp?.error?.description || 'Payment attempt failed.';
        try {
          await api.post('/api/payments/failure', {
            orderId: order.orderId,
            razorpay_order_id: res.razorpayOrderId,
            reason: desc
          });
        } catch {}
        setPaymentMessage({ type: 'error', text: desc });
        await fetchOrderDetails();
      });

      rzp.open();
    } catch (err) {
      setPaymentMessage({ type: 'error', text: err.message || 'Could not initiate payment retry.' });
    } finally {
      setActionLoading(false);
    }
  };

  const formatINR = (amt) => '₹' + Number(amt || 0).toLocaleString('en-IN');

  const formatDateTime = (isoString) => {
    if (!isoString) return '';
    return new Date(isoString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="catalog-container" style={{ padding: '4rem 1.5rem', textAlign: 'center' }}>
        <div style={{
          display: 'inline-block',
          width: '36px',
          height: '36px',
          border: '3px solid #E8E8E6',
          borderTopColor: '#0F0F0F',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite'
        }} />
        <p style={{ color: '#666', marginTop: '1rem', fontSize: '0.9rem' }}>Retrieving order receipt...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (isNotFound) {
    return (
      <div className="catalog-container" style={{ padding: '4rem 1.5rem', maxWidth: '600px', margin: '0 auto', textAlign: 'center' }}>
        <div style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E8E8E6',
          borderRadius: '8px',
          padding: '3rem 2rem',
          boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
        }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🔍</div>
          <h1 style={{ fontSize: '1.4rem', fontWeight: 700, margin: '0 0 0.5rem', color: '#0F0F0F' }}>
            Order Not Found
          </h1>
          <p style={{ color: '#666', fontSize: '0.9rem', lineHeight: 1.5, margin: '0 0 1.5rem' }}>
            The order you are attempting to view with ID <strong style={{ fontFamily: 'monospace' }}>{id}</strong> does not exist, or you do not have permission to view it.
          </p>
          <Link
            to="/orders"
            className="add-to-cart-btn"
            style={{ display: 'inline-block', textDecoration: 'none', padding: '0.65rem 1.5rem', fontSize: '0.85rem' }}
          >
            &larr; Return to My Orders
          </Link>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="catalog-container" style={{ padding: '4rem 1.5rem', maxWidth: '600px', margin: '0 auto', textAlign: 'center' }}>
        <div style={{
          backgroundColor: '#FEF2F2',
          border: '1px solid #FCA5A5',
          borderRadius: '8px',
          padding: '2.5rem 2rem',
          color: '#991B1B'
        }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '0 0 0.5rem' }}>Unable to Load Order</h2>
          <p style={{ fontSize: '0.9rem', margin: '0 0 1.5rem' }}>{error || 'An unexpected error occurred.'}</p>
          <Link
            to="/orders"
            className="btn-auth"
            style={{ textDecoration: 'none', padding: '0.55rem 1.25rem', fontSize: '0.85rem' }}
          >
            &larr; Back to Order History
          </Link>
        </div>
      </div>
    );
  }

  const payBadge = getPaymentBadge(order);
  const canRetryOnline =
    order.paymentProvider === 'razorpay' &&
    order.orderStatus !== 'cancelled' &&
    (order.paymentStatus === 'pending' || order.paymentStatus === 'failed');

  return (
    <div className="catalog-container" style={{ padding: '2.5rem 1.5rem 5rem', maxWidth: '960px', margin: '0 auto' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <Link
          to="/orders"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: '#666', fontSize: '0.85rem', textDecoration: 'none', fontWeight: 500 }}
        >
          &larr; Back to Order History
        </Link>
      </div>

      {/* Order Header Banner */}
      <div style={{
        backgroundColor: '#FFFFFF',
        border: '1px solid #E8E8E6',
        borderRadius: '8px',
        padding: '1.5rem',
        marginBottom: '1.5rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <h1 style={{ fontSize: '1.4rem', fontWeight: 700, margin: 0, color: '#0F0F0F' }}>
              Order #{order.orderId}
            </h1>
            <span style={{
              fontSize: '0.75rem',
              fontWeight: 600,
              padding: '0.2rem 0.6rem',
              borderRadius: '12px',
              backgroundColor: order.orderStatus === 'cancelled' ? '#FEE2E2' : '#DCFCE7',
              color: order.orderStatus === 'cancelled' ? '#991B1B' : '#15803D',
              textTransform: 'capitalize'
            }}>
              ● {(order.orderStatus || 'Placed').replace('_', ' ')}
            </span>
          </div>
          <p style={{ color: '#666', fontSize: '0.85rem', margin: '0.35rem 0 0' }}>
            Placed on {formatDateTime(order.createdAt)}
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.4rem' }}>
          <span style={{
            fontSize: '0.8rem',
            fontWeight: 600,
            padding: '0.3rem 0.75rem',
            borderRadius: '14px',
            backgroundColor: payBadge.bg,
            color: payBadge.color
          }}>
            {payBadge.text}
          </span>
          {order.razorpayPaymentId && (
            <span style={{ fontSize: '0.75rem', color: '#555', fontFamily: 'monospace' }}>
              Payment Ref: {order.razorpayPaymentId}
            </span>
          )}
        </div>
      </div>

      {paymentMessage && (
        <div style={{
          marginBottom: '1.5rem',
          padding: '0.85rem 1.25rem',
          borderRadius: '6px',
          backgroundColor: paymentMessage.type === 'error' ? '#FEF2F2' : '#F0FDF4',
          border: `1px solid ${paymentMessage.type === 'error' ? '#FECACA' : '#BBF7D0'}`,
          color: paymentMessage.type === 'error' ? '#991B1B' : '#166534',
          fontSize: '0.88rem'
        }}>
          {paymentMessage.text}
        </div>
      )}

      {canRetryOnline && (
        <div style={{
          backgroundColor: '#FFFBEB',
          border: '1px solid #FDE68A',
          borderRadius: '8px',
          padding: '1rem 1.25rem',
          marginBottom: '1.5rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <div style={{ fontSize: '0.88rem', color: '#92400E' }}>
            <strong>Payment Action Needed:</strong>{' '}
            {order.paymentFailureReason || 'This online payment is pending verification or previously failed.'}
          </div>
          <div style={{ display: 'flex', gap: '0.6rem' }}>
            <button
              type="button"
              disabled={actionLoading}
              onClick={handleRetryPayment}
              className="btn-auth btn-auth-primary"
              style={{ padding: '0.45rem 1rem', fontSize: '0.82rem' }}
            >
              Retry Payment
            </button>
            <button
              type="button"
              disabled={actionLoading}
              onClick={handleRefreshPaymentStatus}
              className="btn-auth"
              style={{ padding: '0.45rem 1rem', fontSize: '0.82rem' }}
            >
              Refresh Payment Status
            </button>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '1.5rem', alignItems: 'start' }}>
        {/* Left Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Purchased Items */}
          <div style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E8E8E6',
            borderRadius: '8px',
            padding: '1.5rem',
            boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
          }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0 0 1.25rem', color: '#0F0F0F', borderBottom: '1px solid #E8E8E6', paddingBottom: '0.75rem' }}>
              Purchased Items ({order.items?.length || 0})
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {order.items?.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingBottom: '1rem',
                    borderBottom: idx < order.items.length - 1 ? '1px solid #F0F0EE' : 'none'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    {item.image && (
                      <img
                        src={item.image}
                        alt={item.productName}
                        style={{ width: '56px', height: '56px', objectFit: 'contain', backgroundColor: '#F9F9F8', borderRadius: '4px', border: '1px solid #E8E8E6' }}
                      />
                    )}
                    <div>
                      <h3 style={{ fontSize: '0.95rem', fontWeight: 600, margin: '0 0 0.25rem', color: '#0F0F0F' }}>
                        {item.productName}
                      </h3>
                      <p style={{ fontSize: '0.8rem', color: '#666', margin: 0 }}>
                        Qty: {item.quantity} {item.size && <span>• Size: {item.size}</span>} • {formatINR(item.unitPrice)} each
                      </p>
                    </div>
                  </div>

                  <span style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0F0F0F' }}>
                    {formatINR(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Delivery & Warehouse Snapshot */}
          {order.warehouseAllocation && (
            <div style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E8E8E6',
              borderRadius: '8px',
              padding: '1.5rem'
            }}>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0 0 1rem', color: '#0F0F0F', borderBottom: '1px solid #E8E8E6', paddingBottom: '0.75rem' }}>
                Warehouse & Delivery Estimate
              </h2>
              <div style={{ fontSize: '0.88rem', color: '#333', lineHeight: 1.7 }}>
                <div><strong>Fulfillment Center:</strong> {order.warehouseAllocation.city} ({order.warehouseAllocation.warehouseName})</div>
                {order.warehouseAllocation.distanceKm != null ? (
                  <div><strong>Estimated Route Distance:</strong> {order.warehouseAllocation.distanceKm} km</div>
                ) : order.warehouseAllocation.indicativeDistanceKm != null ? (
                  <div><strong>Estimated City Distance:</strong> ~{order.warehouseAllocation.indicativeDistanceKm} km (Haversine estimate)</div>
                ) : null}
                {order.warehouseAllocation.estimatedDeliveryWindow && (
                  <div style={{ color: '#166534', fontWeight: 700, marginTop: '0.25rem' }}>
                    {order.warehouseAllocation.estimatedDeliveryWindow}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Delivery Address */}
          <div style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E8E8E6',
            borderRadius: '8px',
            padding: '1.5rem',
            boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
          }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0 0 1rem', color: '#0F0F0F', borderBottom: '1px solid #E8E8E6', paddingBottom: '0.75rem' }}>
              Shipping Address
            </h2>

            <div style={{ fontSize: '0.9rem', color: '#333', lineHeight: 1.6 }}>
              <p style={{ margin: '0 0 0.25rem', fontWeight: 700, color: '#0F0F0F' }}>
                {order.shippingAddress?.fullName}
              </p>
              <p style={{ margin: 0 }}>
                {order.shippingAddress?.addressLine1}
                {order.shippingAddress?.addressLine2 ? `, ${order.shippingAddress.addressLine2}` : ''}
              </p>
              <p style={{ margin: 0 }}>
                {order.shippingAddress?.city}, {order.shippingAddress?.state} — {order.shippingAddress?.postalCode}
              </p>
              <p style={{ margin: 0 }}>{order.shippingAddress?.country || 'India'}</p>
              <p style={{ margin: '0.5rem 0 0', color: '#666' }}>
                Phone: <strong>{order.shippingAddress?.phone}</strong>
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Financial Summary & Payment Information */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E8E8E6',
            borderRadius: '8px',
            padding: '1.5rem',
            boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
          }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0 0 1rem', color: '#0F0F0F', borderBottom: '1px solid #E8E8E6', paddingBottom: '0.75rem' }}>
              Payment Summary
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.88rem', color: '#666' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Product Subtotal</span>
                <span style={{ fontWeight: 600, color: '#0F0F0F' }}>{formatINR(order.subtotal)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Delivery Fee</span>
                <span style={{ fontWeight: 600, color: order.shippingCharge === 0 ? '#15803D' : '#0F0F0F' }}>
                  {order.shippingCharge === 0 ? 'FREE' : formatINR(order.shippingCharge)}
                </span>
              </div>

              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                paddingTop: '0.75rem',
                marginTop: '0.25rem',
                borderTop: '1px solid #E8E8E6',
                fontSize: '1.1rem',
                fontWeight: 800,
                color: '#0F0F0F'
              }}>
                <span>Total Amount</span>
                <span>{formatINR(order.totalAmount)}</span>
              </div>
            </div>

            <div style={{
              marginTop: '1.25rem',
              padding: '0.85rem',
              backgroundColor: '#F9F9F8',
              borderRadius: '6px',
              fontSize: '0.8rem',
              color: '#555',
              lineHeight: 1.5
            }}>
              <div><strong>Method:</strong> {order.paymentProvider === 'razorpay' ? 'Razorpay Online Payment' : 'Pay on Delivery (COD)'}</div>
              <div><strong>Status:</strong> <span style={{ textTransform: 'capitalize' }}>{(order.paymentStatus || '').replace('_', ' ')}</span></div>
              {order.razorpayOrderId && (
                <div style={{ fontFamily: 'monospace', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                  Gateway Order: {order.razorpayOrderId}
                </div>
              )}
              {order.razorpayPaymentId && (
                <div style={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>
                  Payment ID: {order.razorpayPaymentId}
                </div>
              )}
              {order.refundId && (
                <div style={{ fontFamily: 'monospace', fontSize: '0.75rem', color: '#1E40AF' }}>
                  Refund ID: {order.refundId}
                </div>
              )}
            </div>
          </div>

          <div style={{
            backgroundColor: '#F9F9F8',
            border: '1px solid #E8E8E6',
            borderRadius: '8px',
            padding: '1.25rem'
          }}>
            <h3 style={{ fontSize: '0.9rem', fontWeight: 700, margin: '0 0 0.35rem', color: '#0F0F0F' }}>
              Need Help With This Order?
            </h3>
            <p style={{ fontSize: '0.8rem', color: '#666', lineHeight: 1.4, margin: '0 0 0.75rem' }}>
              Reach out to our customer care team with your order reference number <strong>#{order.orderId}</strong>.
            </p>
            <span style={{ fontSize: '0.8rem', color: '#0F0F0F', fontWeight: 600 }}>
              ✉ support@techmart.in
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
