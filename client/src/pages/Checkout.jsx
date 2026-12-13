import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api.js';
import { useCart } from '../hooks/useCart.js';
import { useAuth } from '../hooks/useAuth.js';

const FREE_SHIPPING_THRESHOLD = 3000;
const FLAT_SHIPPING_FEE = 150;
const SUPPORTED_DELIVERY_CITIES = [
  'Delhi', 'Mumbai', 'Hyderabad', 'Kolkata', 'Bengaluru', 'Chennai', 'Pune',
  'Ahmedabad', 'Jaipur', 'Lucknow', 'Chandigarh', 'Kochi', 'Bhopal', 'Indore',
  'Patna', 'Bhubaneswar', 'Guwahati', 'Nagpur', 'Surat', 'Noida', 'Gurugram'
];

/**
 * Dynamically loads Razorpay Checkout SDK script once on demand
 */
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

function getPaymentStatusBadge(order) {
  const status = order?.paymentStatus || 'awaiting_payment';
  switch (status) {
    case 'paid':
      return { label: 'Paid (Verified)', bg: '#DCFCE7', color: '#166534' };
    case 'pending':
      return { label: 'Payment Pending', bg: '#FEF3C7', color: '#92400E' };
    case 'failed':
      return { label: 'Payment Failed', bg: '#FEE2E2', color: '#991B1B' };
    case 'refunded':
      return { label: 'Refunded', bg: '#DBEAFE', color: '#1E40AF' };
    case 'awaiting_payment':
    default:
      return { label: 'Awaiting Payment (Pay on Delivery)', bg: '#FEF3C7', color: '#92400E' };
  }
}

/**
 * TechMart — Checkout & Order Confirmation Page
 * Integrates:
 * - Controlled shipping address with Indian PIN code validation
 * - Explicit Google Maps + Warehouse delivery estimation ("Check delivery estimate")
 * - Dual payment options: Razorpay Test Mode Checkout & Pay on Delivery (COD)
 * - Payment failure handling, retry without duplicate orders, and status refresh
 */
export default function Checkout() {
  const { user } = useAuth();
  const { items, totalPrice, clearCart } = useCart();

  // Address Form State
  const [formData, setFormData] = useState({
    fullName: user?.name || '',
    phone: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India'
  });

  const [formErrors, setFormErrors] = useState({});
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [paymentConfig, setPaymentConfig] = useState({ razorpayEnabled: false, mode: 'test', codEnabled: true });

  // Delivery Estimate State
  const [deliveryEstimate, setDeliveryEstimate] = useState(null);
  const [estimateLoading, setEstimateLoading] = useState(false);
  const [estimateError, setEstimateError] = useState(null);
  const [estimateStale, setEstimateStale] = useState(false);

  // Submission & Recovery State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [pendingOrder, setPendingOrder] = useState(null);
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [statusRefreshing, setStatusRefreshing] = useState(false);

  const activeIdempotencyKeyRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    async function loadPaymentConfig() {
      try {
        const res = await api.get('/api/payments/config');
        if (mounted && res && res.success) {
          setPaymentConfig(res);
          if (res.razorpayEnabled) {
            setPaymentMethod('razorpay');
          }
        }
      } catch {
        // Keep COD default cleanly if payment config unavailable
      }
    }
    loadPaymentConfig();
    return () => {
      mounted = false;
    };
  }, []);

  const getOrGenerateIdempotencyKey = () => {
    if (!activeIdempotencyKeyRef.current) {
      if (typeof window !== 'undefined' && window.crypto && typeof window.crypto.randomUUID === 'function') {
        activeIdempotencyKeyRef.current = 'idem_' + window.crypto.randomUUID();
      } else {
        const bytes = new Uint8Array(16);
        window.crypto.getRandomValues(bytes);
        activeIdempotencyKeyRef.current = 'idem_' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
      }
    }
    return activeIdempotencyKeyRef.current;
  };

  // Mark delivery estimate stale & reset idempotency key when cart items change
  useEffect(() => {
    activeIdempotencyKeyRef.current = null;
    if (deliveryEstimate) {
      setEstimateStale(true);
    }
  }, [items]);

  const estimatedSubtotal = totalPrice;
  const estimatedShipping = estimatedSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_FEE;
  const estimatedTotal = estimatedSubtotal + estimatedShipping;

  const formatINR = (amt) => '₹' + Number(amt || 0).toLocaleString('en-IN');

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: null }));
    }
    if (deliveryEstimate && ['addressLine1', 'addressLine2', 'city', 'state', 'postalCode', 'country'].includes(name)) {
      setEstimateStale(true);
    }
  };

  const validateAddressFields = ({ requirePersonal = true } = {}) => {
    const errors = {};
    if (requirePersonal) {
      if (!formData.fullName.trim()) errors.fullName = 'Full name is required';
      if (!formData.phone.trim()) {
        errors.phone = 'Phone number is required';
      } else if (formData.phone.trim().length < 7) {
        errors.phone = 'Please enter a valid phone number (at least 7 digits)';
      }
    }
    if (!formData.addressLine1.trim()) errors.addressLine1 = 'Street address is required';
    if (!formData.city.trim()) errors.city = 'City is required';
    if (!formData.state.trim()) errors.state = 'State / Province is required';

    const cleanPin = formData.postalCode.replace(/\s+/g, '').trim();
    if (!cleanPin) {
      errors.postalCode = 'PIN / Postal code is required';
    } else if (formData.country.trim().toLowerCase() === 'india' && !/^[1-9][0-9]{5}$/.test(cleanPin)) {
      errors.postalCode = 'Please enter a valid 6-digit Indian PIN code (e.g. 400001)';
    } else if (cleanPin.length < 3) {
      errors.postalCode = 'Please enter a valid postal code';
    }

    setFormErrors((prev) => ({ ...prev, ...errors }));
    return Object.keys(errors).length === 0;
  };

  const buildPayload = (includeIdempotency = true) => ({
    items: items.map((item) => ({
      productId: item.id,
      quantity: item.quantity,
      size: item.size || null
    })),
    shippingAddress: {
      fullName: formData.fullName.trim(),
      phone: formData.phone.trim(),
      addressLine1: formData.addressLine1.trim(),
      addressLine2: formData.addressLine2.trim(),
      city: formData.city.trim(),
      state: formData.state.trim(),
      postalCode: formData.postalCode.replace(/\s+/g, '').trim(),
      country: formData.country.trim()
    },
    ...(includeIdempotency ? { idempotencyKey: getOrGenerateIdempotencyKey() } : {})
  });

  // Explicit "Check delivery estimate" action (never runs on keystroke)
  const handleCheckDeliveryEstimate = async () => {
    setEstimateError(null);
    if (!validateAddressFields({ requirePersonal: false })) {
      return;
    }
    if (items.length === 0) {
      setEstimateError('Your shopping bag is empty.');
      return;
    }

    setEstimateLoading(true);
    try {
      const response = await api.post('/api/delivery/estimate', buildPayload(false));
      setDeliveryEstimate(response);
      setEstimateStale(false);
    } catch (err) {
      setDeliveryEstimate(null);
      setEstimateError(err.message || 'Could not calculate delivery estimate.');
    } finally {
      setEstimateLoading(false);
    }
  };

  // Opens Razorpay Checkout modal for a created/retried backend Razorpay order
  const launchRazorpayCheckout = async ({ keyId, orderId, razorpayOrderId, amount, currency }) => {
    const sdkLoaded = await loadRazorpayScript();
    if (!sdkLoaded || !window.Razorpay) {
      setApiError('Unable to load Razorpay Checkout SDK. Please check your internet connection and retry.');
      return;
    }

    const options = {
      key: keyId,
      amount,
      currency: currency || 'INR',
      name: 'TechMart',
      description: `Order #${orderId}`,
      order_id: razorpayOrderId,
      prefill: {
        name: formData.fullName.trim() || user?.name || '',
        email: user?.email || '',
        contact: formData.phone.trim() || ''
      },
      theme: {
        color: '#0F0F0F'
      },
      handler: async (rzpResponse) => {
        setIsSubmitting(true);
        setApiError(null);
        try {
          const verifyRes = await api.post('/api/payments/verify', {
            orderId,
            razorpay_order_id: rzpResponse.razorpay_order_id,
            razorpay_payment_id: rzpResponse.razorpay_payment_id,
            razorpay_signature: rzpResponse.razorpay_signature
          });

          if (verifyRes && verifyRes.success && verifyRes.order) {
            activeIdempotencyKeyRef.current = null;
            clearCart();
            setPendingOrder(null);
            setConfirmedOrder(verifyRes.order);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
            throw new Error(verifyRes?.message || 'Payment verification failed.');
          }
        } catch (verifyErr) {
          setApiError(verifyErr.message || 'Payment verification failed. You may refresh payment status or retry.');
          await handleRefreshPendingStatus(orderId);
        } finally {
          setIsSubmitting(false);
        }
      },
      modal: {
        ondismiss: async () => {
          try {
            const failRes = await api.post('/api/payments/failure', {
              orderId,
              razorpay_order_id: razorpayOrderId,
              reason: 'Payment window closed before completion.'
            });
            if (failRes && failRes.order) {
              setPendingOrder(failRes.order);
            }
          } catch {}
          setApiError('Payment was not completed. Your order has been saved as pending so you can retry payment anytime.');
        }
      }
    };

    const rzp = new window.Razorpay(options);
    rzp.on('payment.failed', async (failureResp) => {
      const desc = failureResp?.error?.description || 'Payment failed at Razorpay gateway.';
      try {
        const failRes = await api.post('/api/payments/failure', {
          orderId,
          razorpay_order_id: razorpayOrderId,
          reason: desc
        });
        if (failRes && failRes.order) {
          setPendingOrder(failRes.order);
        }
      } catch {}
      setApiError(desc);
    });
    rzp.open();
  };

  const handleRefreshPendingStatus = async (targetOrderId) => {
    if (!targetOrderId) return;
    setStatusRefreshing(true);
    try {
      const res = await api.get(`/api/payments/${targetOrderId}/status`);
      if (res && res.success && res.payment) {
        if (res.payment.paymentStatus === 'paid') {
          const orderRes = await api.get(`/api/orders/${targetOrderId}`);
          if (orderRes && orderRes.order) {
            activeIdempotencyKeyRef.current = null;
            clearCart();
            setPendingOrder(null);
            setConfirmedOrder(orderRes.order);
            return;
          }
        }
        setPendingOrder((prev) => prev ? { ...prev, ...res.payment } : prev);
      }
    } catch (err) {
      setApiError(err.message || 'Failed to refresh payment status.');
    } finally {
      setStatusRefreshing(false);
    }
  };

  const handleRetryRazorpayPayment = async () => {
    if (!pendingOrder || isSubmitting) return;
    setIsSubmitting(true);
    setApiError(null);
    try {
      const res = await api.post('/api/payments/create-order', {
        orderId: pendingOrder.orderId
      });
      if (res && res.alreadyPaid && res.order) {
        clearCart();
        setPendingOrder(null);
        setConfirmedOrder(res.order);
        return;
      }
      if (res && res.razorpayOrderId && res.keyId) {
        setPendingOrder(res.order);
        await launchRazorpayCheckout(res);
      }
    } catch (err) {
      setApiError(err.message || 'Unable to retry payment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!validateAddressFields({ requirePersonal: true })) {
      return;
    }

    if (items.length === 0) {
      setApiError('Your shopping bag is empty. Please add items before placing an order.');
      return;
    }

    setIsSubmitting(true);
    setApiError(null);

    try {
      if (paymentMethod === 'razorpay') {
        const res = await api.post('/api/payments/create-order', buildPayload(true));

        if (res && res.alreadyPaid && res.order) {
          activeIdempotencyKeyRef.current = null;
          clearCart();
          setConfirmedOrder(res.order);
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }

        if (res && res.success && res.razorpayOrderId && res.keyId) {
          setPendingOrder(res.order);
          await launchRazorpayCheckout(res);
        } else {
          throw new Error(res?.message || 'Unable to initialize online payment.');
        }
      } else {
        // Existing Pay on Delivery (COD) Checkout Preserved
        const response = await api.post('/api/orders', buildPayload(true));

        if (response && response.success && response.order) {
          activeIdempotencyKeyRef.current = null;
          clearCart();
          setPendingOrder(null);
          setConfirmedOrder(response.order);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          throw new Error(response.message || 'Failed to place order.');
        }
      }
    } catch (err) {
      setApiError(err.message || 'Could not place order. Please check your details and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // -------------------------------------------------------------
  // View 1: Order Confirmation Screen
  // -------------------------------------------------------------
  if (confirmedOrder) {
    const payBadge = getPaymentStatusBadge(confirmedOrder);
    return (
      <div className="catalog-container" style={{ padding: '3rem 1.5rem 5rem', maxWidth: '820px', margin: '0 auto' }}>
        <div style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E8E8E6',
          borderRadius: '8px',
          padding: '2.5rem',
          boxShadow: '0 4px 16px rgba(0,0,0,0.04)'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              backgroundColor: '#DCFCE7',
              color: '#15803D',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '2rem',
              marginBottom: '1rem'
            }}>
              ✓
            </div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, margin: '0 0 0.5rem', color: '#0F0F0F' }}>
              Order Placed Successfully!
            </h1>
            <p style={{ color: '#666', fontSize: '0.95rem', margin: 0 }}>
              Thank you for choosing TechMart. Your order has been confirmed and allocated for fulfillment.
            </p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: '1rem',
            backgroundColor: '#F9F9F8',
            borderRadius: '6px',
            padding: '1.25rem',
            marginBottom: '1.5rem'
          }}>
            <div>
              <span style={{ fontSize: '0.75rem', color: '#666', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Order Number
              </span>
              <p style={{ fontWeight: 700, fontSize: '0.95rem', margin: '0.25rem 0 0', color: '#0F0F0F' }}>
                {confirmedOrder.orderId}
              </p>
            </div>
            <div>
              <span style={{ fontSize: '0.75rem', color: '#666', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Date Placed
              </span>
              <p style={{ fontWeight: 600, fontSize: '0.9rem', margin: '0.25rem 0 0', color: '#0F0F0F' }}>
                {new Date(confirmedOrder.createdAt || Date.now()).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric'
                })}
              </p>
            </div>
            <div>
              <span style={{ fontSize: '0.75rem', color: '#666', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Order Status
              </span>
              <p style={{ fontWeight: 700, fontSize: '0.9rem', margin: '0.25rem 0 0', color: '#166534', textTransform: 'capitalize' }}>
                ● {confirmedOrder.orderStatus || 'Placed'}
              </p>
            </div>
            <div>
              <span style={{ fontSize: '0.75rem', color: '#666', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Payment Status
              </span>
              <p style={{ fontWeight: 600, fontSize: '0.85rem', margin: '0.25rem 0 0', color: payBadge.color }}>
                {payBadge.label}
              </p>
              {confirmedOrder.razorpayPaymentId && (
                <span style={{ fontSize: '0.72rem', color: '#555', fontFamily: 'monospace' }}>
                  Ref: {confirmedOrder.razorpayPaymentId}
                </span>
              )}
            </div>
          </div>

          {/* Warehouse Allocation & Delivery Window Snapshot */}
          {confirmedOrder.warehouseAllocation && (
            <div style={{
              backgroundColor: '#F0FDF4',
              border: '1px solid #BBF7D0',
              borderRadius: '6px',
              padding: '1rem 1.25rem',
              marginBottom: '2rem',
              fontSize: '0.88rem',
              color: '#14532D'
            }}>
              <strong>Fulfillment & Delivery Snapshot:</strong>{' '}
              Dispatching from <strong>{confirmedOrder.warehouseAllocation.city}</strong>{' '}
              ({confirmedOrder.warehouseAllocation.warehouseName})
              {confirmedOrder.warehouseAllocation.distanceKm != null ? (
                <span> • Approx. {confirmedOrder.warehouseAllocation.distanceKm} km road distance</span>
              ) : confirmedOrder.warehouseAllocation.indicativeDistanceKm != null ? (
                <span> • Est. city distance ~{confirmedOrder.warehouseAllocation.indicativeDistanceKm} km</span>
              ) : null}
              {confirmedOrder.warehouseAllocation.estimatedDeliveryWindow && (
                <div style={{ marginTop: '0.25rem', fontWeight: 600 }}>
                  {confirmedOrder.warehouseAllocation.estimatedDeliveryWindow}
                </div>
              )}
            </div>
          )}

          {/* Purchased Items */}
          <div style={{ marginBottom: '2rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem', borderBottom: '1px solid #E8E8E6', paddingBottom: '0.5rem' }}>
              Purchased Items ({confirmedOrder.items?.length || 0})
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {confirmedOrder.items?.map((item, idx) => (
                <div key={idx} style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.75rem 0',
                  borderBottom: '1px solid #F0F0EE'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    {item.image && (
                      <img
                        src={item.image}
                        alt={item.productName}
                        style={{ width: '48px', height: '48px', objectFit: 'contain', backgroundColor: '#F9F9F8', borderRadius: '4px' }}
                      />
                    )}
                    <div>
                      <p style={{ fontWeight: 600, fontSize: '0.9rem', margin: '0 0 0.2rem', color: '#0F0F0F' }}>
                        {item.productName}
                      </p>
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

          {/* Authoritative Financial Breakdown */}
          <div style={{
            backgroundColor: '#F9F9F8',
            borderRadius: '6px',
            padding: '1.25rem',
            marginBottom: '2rem'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.9rem', color: '#666' }}>
              <span>Product Subtotal</span>
              <span style={{ fontWeight: 600, color: '#0F0F0F' }}>{formatINR(confirmedOrder.subtotal)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', fontSize: '0.9rem', color: '#666' }}>
              <span>Delivery Fee</span>
              <span style={{ fontWeight: 600, color: confirmedOrder.shippingCharge === 0 ? '#166534' : '#0F0F0F' }}>
                {confirmedOrder.shippingCharge === 0 ? 'FREE' : formatINR(confirmedOrder.shippingCharge)}
              </span>
            </div>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              paddingTop: '0.75rem',
              borderTop: '1px solid #E8E8E6',
              fontSize: '1.2rem',
              fontWeight: 800,
              color: '#0F0F0F'
            }}>
              <span>Total Amount</span>
              <span>{formatINR(confirmedOrder.totalAmount)}</span>
            </div>
          </div>

          {/* Delivery Address Snapshot */}
          <div style={{ marginBottom: '2.5rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.5rem', color: '#0F0F0F' }}>
              Delivery Address
            </h3>
            <p style={{ fontSize: '0.9rem', color: '#444', lineHeight: 1.5, margin: 0 }}>
              <strong>{confirmedOrder.shippingAddress?.fullName}</strong><br />
              {confirmedOrder.shippingAddress?.addressLine1}
              {confirmedOrder.shippingAddress?.addressLine2 ? `, ${confirmedOrder.shippingAddress.addressLine2}` : ''}<br />
              {confirmedOrder.shippingAddress?.city}, {confirmedOrder.shippingAddress?.state} — {confirmedOrder.shippingAddress?.postalCode}<br />
              {confirmedOrder.shippingAddress?.country}<br />
              Phone: {confirmedOrder.shippingAddress?.phone}
            </p>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <Link
              to={`/orders/${confirmedOrder.orderId}`}
              className="btn-auth"
              style={{ display: 'inline-block', padding: '0.75rem 1.5rem', textDecoration: 'none', fontSize: '0.9rem' }}
            >
              View Order Receipt
            </Link>
            <Link
              to="/"
              className="btn-auth btn-auth-primary"
              style={{ display: 'inline-block', padding: '0.75rem 2rem', textDecoration: 'none', fontSize: '0.95rem' }}
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // View 2: Empty Cart State
  // -------------------------------------------------------------
  if (items.length === 0) {
    return (
      <div className="catalog-container" style={{ padding: '5rem 1.5rem', textAlign: 'center', maxWidth: '580px', margin: '0 auto' }}>
        <div style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E8E8E6',
          borderRadius: '8px',
          padding: '3rem 2rem'
        }}>
          <span style={{ fontSize: '3rem', display: 'block', marginBottom: '1rem' }}>🛍️</span>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem', color: '#0F0F0F' }}>
            Your Shopping Bag is Empty
          </h2>
          <p style={{ color: '#666', fontSize: '0.95rem', marginBottom: '1.5rem' }}>
            You cannot proceed to checkout without any items in your bag. Explore our curated collections to get started.
          </p>
          <Link
            to="/"
            className="btn-auth btn-auth-primary"
            style={{ display: 'inline-block', padding: '0.65rem 1.5rem', textDecoration: 'none' }}
          >
            Explore Catalogues
          </Link>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // View 3: Checkout Form & Summary
  // -------------------------------------------------------------
  return (
    <div className="catalog-container" style={{ padding: '2rem 1.5rem 5rem', maxWidth: '1100px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '1.85rem', fontWeight: 800, margin: '0 0 2rem', color: '#0F0F0F' }}>
        Secure Checkout
      </h1>

      {apiError && (
        <div style={{
          backgroundColor: '#FEF2F2',
          border: '1px solid #FECACA',
          borderRadius: '6px',
          padding: '1rem 1.25rem',
          color: '#991B1B',
          fontSize: '0.9rem',
          marginBottom: '1.5rem'
        }}>
          <strong>Checkout notice:</strong> {apiError}
        </div>
      )}

      {/* Pending / Failed Online Order Recovery Banner */}
      {pendingOrder && pendingOrder.paymentStatus !== 'paid' && (
        <div style={{
          backgroundColor: '#FFFBEB',
          border: '1px solid #FDE68A',
          borderRadius: '6px',
          padding: '1rem 1.25rem',
          marginBottom: '2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <div style={{ fontSize: '0.88rem', color: '#92400E' }}>
            <strong>Order #{pendingOrder.orderId}</strong> is currently{' '}
            <span style={{ textTransform: 'uppercase', fontWeight: 700 }}>{pendingOrder.paymentStatus}</span>.
            {pendingOrder.paymentFailureReason && (
              <div style={{ fontSize: '0.8rem', marginTop: '0.2rem' }}>{pendingOrder.paymentFailureReason}</div>
            )}
          </div>
          <div style={{ display: 'flex', gap: '0.65rem' }}>
            <button
              type="button"
              onClick={handleRetryRazorpayPayment}
              disabled={isSubmitting}
              className="btn-auth btn-auth-primary"
              style={{ padding: '0.45rem 1rem', fontSize: '0.82rem' }}
            >
              Retry Payment
            </button>
            <button
              type="button"
              onClick={() => handleRefreshPendingStatus(pendingOrder.orderId)}
              disabled={statusRefreshing}
              className="btn-auth"
              style={{ padding: '0.45rem 1rem', fontSize: '0.82rem' }}
            >
              {statusRefreshing ? 'Checking...' : 'Refresh Status'}
            </button>
          </div>
        </div>
      )}

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '3rem',
        alignItems: 'start'
      }}>
        {/* Left Column: Delivery Address, Delivery Estimate, Payment Method */}
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.25rem', color: '#0F0F0F' }}>
            1. Delivery Address
          </h2>

          <form onSubmit={handlePlaceOrder} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* Full Name */}
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem', color: '#333' }}>
                Full Name *
              </label>
              <input
                type="text"
                name="fullName"
                value={formData.fullName}
                onChange={handleInputChange}
                className="filter-select"
                style={{ width: '100%', padding: '0.65rem 0.75rem', borderColor: formErrors.fullName ? '#DC2626' : undefined }}
                placeholder="e.g. Priya Sharma"
              />
              {formErrors.fullName && (
                <span style={{ fontSize: '0.75rem', color: '#DC2626', display: 'block', marginTop: '0.25rem' }}>
                  {formErrors.fullName}
                </span>
              )}
            </div>

            {/* Phone */}
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem', color: '#333' }}>
                Phone Number *
              </label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                className="filter-select"
                style={{ width: '100%', padding: '0.65rem 0.75rem', borderColor: formErrors.phone ? '#DC2626' : undefined }}
                placeholder="e.g. 9876543210"
              />
              {formErrors.phone && (
                <span style={{ fontSize: '0.75rem', color: '#DC2626', display: 'block', marginTop: '0.25rem' }}>
                  {formErrors.phone}
                </span>
              )}
            </div>

            {/* Street Address */}
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem', color: '#333' }}>
                Street Address *
              </label>
              <input
                type="text"
                name="addressLine1"
                value={formData.addressLine1}
                onChange={handleInputChange}
                className="filter-select"
                style={{ width: '100%', padding: '0.65rem 0.75rem', borderColor: formErrors.addressLine1 ? '#DC2626' : undefined }}
                placeholder="House / Flat / Block No., Street"
              />
              {formErrors.addressLine1 && (
                <span style={{ fontSize: '0.75rem', color: '#DC2626', display: 'block', marginTop: '0.25rem' }}>
                  {formErrors.addressLine1}
                </span>
              )}
            </div>

            {/* Address Line 2 */}
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem', color: '#333' }}>
                Apartment, Suite, Landmark (Optional)
              </label>
              <input
                type="text"
                name="addressLine2"
                value={formData.addressLine2}
                onChange={handleInputChange}
                className="filter-select"
                style={{ width: '100%', padding: '0.65rem 0.75rem' }}
                placeholder="Nearby Landmark"
              />
            </div>

            {/* City & State Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem', color: '#333' }}>
                  City *
                </label>
                <input
                  type="text"
                  name="city"
                  list="techmart-supported-cities"
                  value={formData.city}
                  onChange={handleInputChange}
                  className="filter-select"
                  style={{ width: '100%', padding: '0.65rem 0.75rem', borderColor: formErrors.city ? '#DC2626' : undefined }}
                  placeholder="e.g. Mumbai"
                />
                <datalist id="techmart-supported-cities">
                  {SUPPORTED_DELIVERY_CITIES.map((cityName) => (
                    <option key={cityName} value={cityName} />
                  ))}
                </datalist>
                {formErrors.city && (
                  <span style={{ fontSize: '0.75rem', color: '#DC2626', display: 'block', marginTop: '0.25rem' }}>
                    {formErrors.city}
                  </span>
                )}
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem', color: '#333' }}>
                  State / Province *
                </label>
                <input
                  type="text"
                  name="state"
                  value={formData.state}
                  onChange={handleInputChange}
                  className="filter-select"
                  style={{ width: '100%', padding: '0.65rem 0.75rem', borderColor: formErrors.state ? '#DC2626' : undefined }}
                  placeholder="e.g. Maharashtra"
                />
                {formErrors.state && (
                  <span style={{ fontSize: '0.75rem', color: '#DC2626', display: 'block', marginTop: '0.25rem' }}>
                    {formErrors.state}
                  </span>
                )}
              </div>
            </div>

            {/* Postal Code & Country */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem', color: '#333' }}>
                  Postal / PIN Code *
                </label>
                <input
                  type="text"
                  name="postalCode"
                  value={formData.postalCode}
                  onChange={handleInputChange}
                  className="filter-select"
                  style={{ width: '100%', padding: '0.65rem 0.75rem', borderColor: formErrors.postalCode ? '#DC2626' : undefined }}
                  placeholder="e.g. 400001"
                />
                {formErrors.postalCode && (
                  <span style={{ fontSize: '0.75rem', color: '#DC2626', display: 'block', marginTop: '0.25rem' }}>
                    {formErrors.postalCode}
                  </span>
                )}
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem', color: '#333' }}>
                  Country
                </label>
                <input
                  type="text"
                  name="country"
                  value={formData.country}
                  disabled
                  className="filter-select"
                  style={{ width: '100%', padding: '0.65rem 0.75rem', backgroundColor: '#F0F0EE', cursor: 'not-allowed' }}
                />
              </div>
            </div>

            {/* Warehouse & Google Maps Delivery Estimate Box */}
            <div style={{
              marginTop: '0.75rem',
              padding: '1.15rem',
              backgroundColor: '#F9F9F8',
              borderRadius: '6px',
              border: '1px solid #E8E8E6'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div>
                  <strong style={{ fontSize: '0.9rem', color: '#0F0F0F' }}>Delivery & Warehouse Check</strong>
                  <p style={{ fontSize: '0.78rem', color: '#666', margin: '0.15rem 0 0' }}>
                    Verify stock availability & estimated transit timeline for your PIN code.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCheckDeliveryEstimate}
                  disabled={estimateLoading}
                  className="btn-auth"
                  style={{ padding: '0.45rem 0.9rem', fontSize: '0.82rem', fontWeight: 600 }}
                >
                  {estimateLoading ? 'Calculating...' : 'Check delivery estimate'}
                </button>
              </div>

              {estimateError && (
                <div style={{ marginTop: '0.75rem', padding: '0.65rem 0.85rem', backgroundColor: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '4px', color: '#991B1B', fontSize: '0.82rem' }}>
                  {estimateError}
                </div>
              )}

              {deliveryEstimate && (
                <div style={{
                  marginTop: '0.85rem',
                  padding: '0.85rem',
                  backgroundColor: '#FFFFFF',
                  border: `1px solid ${estimateStale ? '#FDE68A' : '#BBF7D0'}`,
                  borderRadius: '5px',
                  fontSize: '0.84rem'
                }}>
                  {estimateStale && (
                    <div style={{ color: '#92400E', fontWeight: 600, fontSize: '0.78rem', marginBottom: '0.4rem' }}>
                      Address or cart changed — click &ldquo;Check delivery estimate&rdquo; to refresh.
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
                    <span>Serviceability:</span>
                    <strong style={{ color: deliveryEstimate.serviceable ? '#166534' : '#991B1B' }}>
                      {deliveryEstimate.serviceable ? '✓ Serviceable' : '✕ Not Serviceable'}
                    </strong>
                  </div>
                  {deliveryEstimate.selectedWarehouse && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
                      <span>Dispatch Warehouse:</span>
                      <strong>{deliveryEstimate.selectedWarehouse.city}</strong>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
                    <span>{deliveryEstimate.distanceKm != null ? 'Approximate Road Distance:' : 'Estimated City Distance:'}</span>
                    <strong>
                      {deliveryEstimate.distanceKm != null
                        ? `${deliveryEstimate.distanceKm} km`
                        : deliveryEstimate.indicativeDistanceKm != null
                          ? `~${deliveryEstimate.indicativeDistanceKm} km (city-level Haversine estimate)`
                          : 'Unavailable (Fallback estimate)'}
                    </strong>
                  </div>
                  {deliveryEstimate.citySupported === false && deliveryEstimate.fallbackReason && (
                    <div style={{ marginTop: '0.35rem', padding: '0.45rem 0.6rem', backgroundColor: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '4px', fontSize: '0.78rem', color: '#92400E' }}>
                      {deliveryEstimate.fallbackReason}
                    </div>
                  )}
                  {deliveryEstimate.estimatedDeliveryWindow && (
                    <div style={{ marginTop: '0.45rem', paddingTop: '0.45rem', borderTop: '1px solid #F0F0EE', fontWeight: 700, color: '#0F0F0F' }}>
                      {deliveryEstimate.estimatedDeliveryWindow}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Payment Method Selection */}
            <div style={{
              marginTop: '1rem',
              padding: '1.25rem',
              backgroundColor: '#F9F9F8',
              borderRadius: '6px',
              border: '1px solid #E8E8E6'
            }}>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 700, margin: '0 0 0.75rem', color: '#0F0F0F' }}>
                2. Payment Method
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {/* Razorpay Option */}
                <label style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.75rem',
                  cursor: paymentConfig.razorpayEnabled ? 'pointer' : 'not-allowed',
                  opacity: paymentConfig.razorpayEnabled ? 1 : 0.6,
                  padding: '0.85rem',
                  backgroundColor: '#FFFFFF',
                  border: paymentMethod === 'razorpay' ? '1.5px solid #0F0F0F' : '1px solid #E5E5E3',
                  borderRadius: '6px'
                }}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="razorpay"
                    disabled={!paymentConfig.razorpayEnabled}
                    checked={paymentMethod === 'razorpay'}
                    onChange={() => setPaymentMethod('razorpay')}
                    style={{ marginTop: '0.2rem', accentColor: '#0F0F0F' }}
                  />
                  <div>
                    <strong style={{ fontSize: '0.9rem', color: '#0F0F0F', display: 'block' }}>
                      Online Payment via Razorpay ({paymentConfig.mode === 'test' ? 'Test Mode' : 'Live'})
                    </strong>
                    <span style={{ fontSize: '0.8rem', color: '#555', marginTop: '0.2rem', display: 'block', lineHeight: 1.4 }}>
                      {paymentConfig.razorpayEnabled
                        ? 'Pay securely using UPI, Credit/Debit Cards, NetBanking, or Wallets.'
                        : 'Gateway keys not configured in environment. Please use Pay on Delivery.'}
                    </span>
                  </div>
                </label>

                {/* Preserved COD Option */}
                <label style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.75rem',
                  cursor: 'pointer',
                  padding: '0.85rem',
                  backgroundColor: '#FFFFFF',
                  border: paymentMethod === 'cod' ? '1.5px solid #0F0F0F' : '1px solid #E5E5E3',
                  borderRadius: '6px'
                }}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cod"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    style={{ marginTop: '0.2rem', accentColor: '#0F0F0F' }}
                  />
                  <div>
                    <strong style={{ fontSize: '0.9rem', color: '#0F0F0F', display: 'block' }}>
                      Pay on Delivery (Cash / UPI / Card)
                    </strong>
                    <span style={{ fontSize: '0.8rem', color: '#555', marginTop: '0.2rem', display: 'block', lineHeight: 1.4 }}>
                      Pay securely at your doorstep when your package arrives. No advance payment required.
                    </span>
                  </div>
                </label>
              </div>
            </div>

            {/* Submit Action */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="add-to-cart-btn"
              style={{
                marginTop: '1rem',
                padding: '0.9rem',
                fontSize: '1rem',
                fontWeight: 700,
                backgroundColor: isSubmitting ? '#666' : '#0F0F0F',
                cursor: isSubmitting ? 'not-allowed' : 'pointer'
              }}
            >
              {isSubmitting
                ? 'Processing...'
                : paymentMethod === 'razorpay'
                  ? `Pay & Place Order • ${formatINR(estimatedTotal)}`
                  : `Place Order • ${formatINR(estimatedTotal)}`}
            </button>
          </form>
        </div>

        {/* Right Column: Order Summary */}
        <div style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E8E8E6',
          borderRadius: '8px',
          padding: '1.5rem',
          boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
        }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.25rem', color: '#0F0F0F' }}>
            Order Summary ({items.reduce((acc, i) => acc + i.quantity, 0)} items)
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem', maxHeight: '360px', overflowY: 'auto' }}>
            {items.map((item, idx) => (
              <div key={idx} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                {item.image && (
                  <img
                    src={item.image}
                    alt={item.name}
                    style={{ width: '48px', height: '48px', objectFit: 'contain', backgroundColor: '#F9F9F8', borderRadius: '4px' }}
                  />
                )}
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: '0.85rem', fontWeight: 600, margin: '0 0 0.2rem', color: '#0F0F0F' }}>
                    {item.name}
                  </p>
                  <p style={{ fontSize: '0.75rem', color: '#666', margin: 0 }}>
                    Qty: {item.quantity} {item.size && <span>• Size: {item.size}</span>}
                  </p>
                </div>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0F0F0F' }}>
                  {formatINR(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div style={{ borderTop: '1px solid #E8E8E6', paddingTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: '#666' }}>
              <span>Subtotal</span>
              <span style={{ fontWeight: 600, color: '#0F0F0F' }}>{formatINR(estimatedSubtotal)}</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: '#666' }}>
              <span>Delivery Fee</span>
              <span style={{ fontWeight: 600, color: estimatedShipping === 0 ? '#166534' : '#0F0F0F' }}>
                {estimatedShipping === 0 ? 'FREE' : formatINR(estimatedShipping)}
              </span>
            </div>

            <div style={{ fontSize: '0.75rem', color: '#666', backgroundColor: '#F9F9F8', padding: '0.5rem', borderRadius: '4px' }}>
              {estimatedSubtotal >= FREE_SHIPPING_THRESHOLD ? (
                <span style={{ color: '#166534', fontWeight: 600 }}>
                  ✓ Qualifying for FREE Delivery (Orders over ₹3,000)
                </span>
              ) : (
                <span>
                  Flat delivery fee of ₹150 applies. Orders over ₹3,000 qualify for FREE delivery.
                </span>
              )}
            </div>

            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              borderTop: '1px solid #E8E8E6',
              paddingTop: '0.75rem',
              fontSize: '1.15rem',
              fontWeight: 800,
              color: '#0F0F0F'
            }}>
              <span>Estimated Total</span>
              <span>{formatINR(estimatedTotal)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
