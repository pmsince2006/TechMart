import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api.js';

const TRANSITION_OPTIONS = {
  pending_payment: ['cancelled'],
  placed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: []
};

/**
 * Admin Order & Payment Management Panel
 * Supports search by order ID/name, filter by orderStatus, paymentStatus, paymentProvider, date range,
 * full order details drawer, validated status transitions, and Razorpay refund confirmation.
 */
export default function AdminOrdersTab() {
  const [orders, setOrders] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalOrders, setTotalOrders] = useState(0);

  const [search, setSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');
  const [paymentProviderFilter, setPaymentProviderFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [actionOrderId, setActionOrderId] = useState(null);

  const loadOrders = useCallback(async (targetPage = page) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        all: 'true',
        page: String(targetPage),
        limit: '8'
      });
      if (search.trim()) params.set('search', search.trim());
      if (orderStatusFilter !== 'all') params.set('orderStatus', orderStatusFilter);
      if (paymentStatusFilter !== 'all') params.set('paymentStatus', paymentStatusFilter);
      if (paymentProviderFilter !== 'all') params.set('paymentProvider', paymentProviderFilter);
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);

      const res = await api.get(`/api/orders?${params.toString()}`);
      if (res && res.success) {
        setOrders(res.orders || []);
        setPage(res.page || targetPage);
        setTotalPages(res.totalPages || 1);
        setTotalOrders(res.total || 0);
      }
    } catch (err) {
      setError(err.message || 'Failed to load platform orders.');
    } finally {
      setLoading(false);
    }
  }, [page, search, orderStatusFilter, paymentStatusFilter, paymentProviderFilter, startDate, endDate]);

  useEffect(() => {
    loadOrders(page);
  }, [loadOrders, page]);

  const handleStatusChange = async (orderId, newStatus) => {
    setNotice(null);
    setError(null);
    setActionOrderId(orderId);
    try {
      const res = await api.patch(`/api/orders/${orderId}/status`, { orderStatus: newStatus });
      if (res && res.success) {
        setNotice(res.message);
        if (selectedOrder && selectedOrder.orderId === orderId) {
          setSelectedOrder(res.order);
        }
        await loadOrders(page);
      }
    } catch (err) {
      setError(err.message || 'Failed to update order status.');
    } finally {
      setActionOrderId(null);
    }
  };

  const handleRefund = async (orderId) => {
    setNotice(null);
    setError(null);
    setActionOrderId(orderId);
    try {
      const res = await api.post(`/api/payments/${orderId}/refund`, {
        reason: 'Admin initiated refund from console'
      });
      if (res && res.success) {
        setNotice(res.message);
        if (selectedOrder && selectedOrder.orderId === orderId) {
          setSelectedOrder(res.order);
        }
        await loadOrders(page);
      }
    } catch (err) {
      setError(err.message || 'Refund initiation failed.');
    } finally {
      setActionOrderId(null);
    }
  };

  const formatINR = (amt) => '₹' + Number(amt || 0).toLocaleString('en-IN');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.25rem', margin: 0 }}>
          Platform Orders & Payments ({totalOrders})
        </h3>
        <button
          type="button"
          onClick={() => loadOrders(page)}
          className="btn-auth"
          style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
        >
          Refresh Orders
        </button>
      </div>

      {/* Filters Toolbar */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
        gap: '0.6rem',
        padding: '0.9rem',
        backgroundColor: '#F9F9F8',
        border: '1px solid #E8E8E6',
        borderRadius: '6px'
      }}>
        <input
          type="text"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search Order ID, name, PIN..."
          className="filter-select"
          style={{ padding: '0.4rem 0.65rem', fontSize: '0.8rem' }}
        />

        <select
          value={orderStatusFilter}
          onChange={(e) => { setOrderStatusFilter(e.target.value); setPage(1); }}
          className="filter-select"
          style={{ padding: '0.4rem 0.65rem', fontSize: '0.8rem' }}
        >
          <option value="all">All Order Statuses</option>
          <option value="pending_payment">Pending Payment</option>
          <option value="placed">Placed</option>
          <option value="processing">Processing</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <select
          value={paymentStatusFilter}
          onChange={(e) => { setPaymentStatusFilter(e.target.value); setPage(1); }}
          className="filter-select"
          style={{ padding: '0.4rem 0.65rem', fontSize: '0.8rem' }}
        >
          <option value="all">All Payment Statuses</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="awaiting_payment">Awaiting Payment (COD)</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>

        <select
          value={paymentProviderFilter}
          onChange={(e) => { setPaymentProviderFilter(e.target.value); setPage(1); }}
          className="filter-select"
          style={{ padding: '0.4rem 0.65rem', fontSize: '0.8rem' }}
        >
          <option value="all">All Providers</option>
          <option value="razorpay">Razorpay Online</option>
          <option value="cod">Pay on Delivery (COD)</option>
        </select>

        <input
          type="date"
          value={startDate}
          onChange={(e) => { setStartDate(e.target.value); setPage(1); }}
          title="From Date"
          className="filter-select"
          style={{ padding: '0.4rem 0.55rem', fontSize: '0.8rem' }}
        />

        <input
          type="date"
          value={endDate}
          onChange={(e) => { setEndDate(e.target.value); setPage(1); }}
          title="To Date"
          className="filter-select"
          style={{ padding: '0.4rem 0.55rem', fontSize: '0.8rem' }}
        />
      </div>

      {error && (
        <div style={{ padding: '0.85rem 1rem', backgroundColor: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '6px', color: '#991B1B', fontSize: '0.88rem' }}>
          {error}
        </div>
      )}
      {notice && (
        <div style={{ padding: '0.85rem 1rem', backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: '6px', color: '#166534', fontSize: '0.88rem' }}>
          {notice}
        </div>
      )}

      {/* Selected Order Detailed Fulfillment Drawer */}
      {selectedOrder && (
        <div style={{
          border: '1px solid #0F0F0F',
          borderRadius: '6px',
          padding: '1.25rem',
          backgroundColor: '#F9F9F8'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid #E8E8E6', paddingBottom: '0.75rem' }}>
            <div>
              <h4 style={{ margin: 0, fontSize: '1.05rem', fontFamily: 'monospace' }}>
                Order #{selectedOrder.orderId}
              </h4>
              <span style={{ fontSize: '0.78rem', color: '#666' }}>
                Customer ID: {selectedOrder.userId} · Placed: {new Date(selectedOrder.createdAt).toLocaleString('en-IN')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedOrder(null)}
              className="btn-auth"
              style={{ padding: '0.3rem 0.75rem', fontSize: '0.78rem' }}
            >
              Close Details
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1rem', fontSize: '0.82rem' }}>
            <div style={{ backgroundColor: '#FFF', padding: '0.85rem', borderRadius: '4px', border: '1px solid #E8E8E6' }}>
              <strong style={{ display: 'block', marginBottom: '0.35rem' }}>Customer & Shipping</strong>
              <div>{selectedOrder.shippingAddress?.fullName}</div>
              <div>{selectedOrder.shippingAddress?.addressLine1}</div>
              {selectedOrder.shippingAddress?.addressLine2 && <div>{selectedOrder.shippingAddress.addressLine2}</div>}
              <div>{selectedOrder.shippingAddress?.city}, {selectedOrder.shippingAddress?.state} — {selectedOrder.shippingAddress?.postalCode}</div>
              <div>Phone: {selectedOrder.shippingAddress?.phone}</div>
            </div>

            <div style={{ backgroundColor: '#FFF', padding: '0.85rem', borderRadius: '4px', border: '1px solid #E8E8E6' }}>
              <strong style={{ display: 'block', marginBottom: '0.35rem' }}>Warehouse & Delivery</strong>
              {selectedOrder.warehouseAllocation ? (
                <>
                  <div>Hub: <strong>{selectedOrder.warehouseAllocation.city}</strong> ({selectedOrder.warehouseAllocation.warehouseId})</div>
                  <div>
                    Distance:{' '}
                    {selectedOrder.warehouseAllocation.distanceKm != null
                      ? `${selectedOrder.warehouseAllocation.distanceKm} km (road route)`
                      : selectedOrder.warehouseAllocation.indicativeDistanceKm != null
                        ? `~${selectedOrder.warehouseAllocation.indicativeDistanceKm} km (city-level Haversine estimate)`
                        : 'Fallback / Unconfigured'}
                  </div>
                  <div>Window: {selectedOrder.warehouseAllocation.estimatedDeliveryWindow || '—'}</div>
                </>
              ) : (
                <div style={{ color: '#666' }}>Legacy unallocated order</div>
              )}
              {selectedOrder.reservationId && (
                <div style={{ marginTop: '0.35rem', fontFamily: 'monospace', fontSize: '0.74rem' }}>
                  Reservation: {selectedOrder.reservationId}
                </div>
              )}
            </div>

            <div style={{ backgroundColor: '#FFF', padding: '0.85rem', borderRadius: '4px', border: '1px solid #E8E8E6' }}>
              <strong style={{ display: 'block', marginBottom: '0.35rem' }}>Payment & Totals</strong>
              <div>Provider: <strong style={{ textTransform: 'uppercase' }}>{selectedOrder.paymentProvider || 'cod'}</strong></div>
              <div>Payment Status: <strong style={{ textTransform: 'capitalize' }}>{(selectedOrder.paymentStatus || '').replace('_', ' ')}</strong></div>
              {selectedOrder.razorpayOrderId && <div style={{ fontFamily: 'monospace', fontSize: '0.72rem' }}>RZP Order: {selectedOrder.razorpayOrderId}</div>}
              {selectedOrder.razorpayPaymentId && <div style={{ fontFamily: 'monospace', fontSize: '0.72rem' }}>RZP Pay: {selectedOrder.razorpayPaymentId}</div>}
              {selectedOrder.refundId && <div style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#1E40AF' }}>Refund: {selectedOrder.refundId}</div>}
              <div style={{ marginTop: '0.35rem', borderTop: '1px solid #F0F0EE', paddingTop: '0.35rem' }}>
                Subtotal: {formatINR(selectedOrder.subtotal)} · Shipping: {selectedOrder.shippingCharge === 0 ? 'FREE' : formatINR(selectedOrder.shippingCharge)} · <strong>Total: {formatINR(selectedOrder.totalAmount)}</strong>
              </div>
            </div>
          </div>

          <div style={{ backgroundColor: '#FFF', padding: '0.85rem', borderRadius: '4px', border: '1px solid #E8E8E6', fontSize: '0.8rem' }}>
            <strong style={{ display: 'block', marginBottom: '0.45rem' }}>Purchased Items ({selectedOrder.items?.length || 0})</strong>
            {selectedOrder.items?.map((item, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.25rem 0', borderBottom: idx < selectedOrder.items.length - 1 ? '1px solid #F5F5F4' : 'none' }}>
                <span>
                  <strong>{item.productName}</strong> (<code>{item.productId}</code>) × {item.quantity} {item.size ? `[${item.size}]` : ''}
                </span>
                <span style={{ fontWeight: 700 }}>{formatINR(item.lineTotal)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <p style={{ color: '#666' }}>Loading orders...</p>
      ) : orders.length === 0 ? (
        <p style={{ color: '#666' }}>No orders match the selected filters.</p>
      ) : (
        <div style={{ overflowX: 'auto', border: '1px solid #E8E8E6', borderRadius: '6px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
            <thead>
              <tr style={{ backgroundColor: '#F9F9F8', borderBottom: '1px solid #E8E8E6', textAlign: 'left' }}>
                <th style={{ padding: '0.65rem 0.75rem' }}>Order</th>
                <th style={{ padding: '0.65rem 0.75rem' }}>Customer</th>
                <th style={{ padding: '0.65rem 0.75rem' }}>Total</th>
                <th style={{ padding: '0.65rem 0.75rem' }}>Payment</th>
                <th style={{ padding: '0.65rem 0.75rem' }}>Warehouse</th>
                <th style={{ padding: '0.65rem 0.75rem' }}>Order Status</th>
                <th style={{ padding: '0.65rem 0.75rem' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((ord) => {
                const nextStates = TRANSITION_OPTIONS[ord.orderStatus] || [];
                const canRefund = ord.paymentProvider === 'razorpay' && ord.paymentStatus === 'paid' && !ord.refundId;
                const isBusy = actionOrderId === ord.orderId;
                return (
                  <tr key={ord.orderId} style={{ borderBottom: '1px solid #F0F0EE' }}>
                    <td style={{ padding: '0.6rem 0.75rem' }}>
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(ord)}
                        style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontFamily: 'monospace', fontWeight: 700, color: '#0F0F0F', textDecoration: 'underline' }}
                      >
                        {ord.orderId}
                      </button>
                      <div style={{ fontSize: '0.7rem', color: '#777' }}>
                        {new Date(ord.createdAt).toLocaleDateString('en-IN')} · {ord.items?.length || 0} item(s)
                      </div>
                    </td>
                    <td style={{ padding: '0.6rem 0.75rem' }}>
                      <div style={{ fontWeight: 600 }}>{ord.shippingAddress?.fullName}</div>
                      <div style={{ fontSize: '0.72rem', color: '#666' }}>
                        {ord.shippingAddress?.city} ({ord.shippingAddress?.postalCode})
                      </div>
                    </td>
                    <td style={{ padding: '0.6rem 0.75rem', fontWeight: 700 }}>
                      {formatINR(ord.totalAmount)}
                    </td>
                    <td style={{ padding: '0.6rem 0.75rem' }}>
                      <div style={{ fontWeight: 600, textTransform: 'capitalize' }}>
                        {ord.paymentProvider === 'razorpay' ? 'Razorpay' : 'COD'} • {(ord.paymentStatus || '').replace('_', ' ')}
                      </div>
                      {ord.razorpayPaymentId && (
                        <div style={{ fontSize: '0.68rem', fontFamily: 'monospace', color: '#666' }}>{ord.razorpayPaymentId}</div>
                      )}
                    </td>
                    <td style={{ padding: '0.6rem 0.75rem' }}>
                      {ord.warehouseAllocation ? (
                        <div>
                          <strong>{ord.warehouseAllocation.city}</strong>
                          <div style={{ fontSize: '0.7rem', color: '#666' }}>{ord.warehouseAllocation.warehouseId}</div>
                        </div>
                      ) : (
                        <span style={{ color: '#999' }}>Legacy</span>
                      )}
                    </td>
                    <td style={{ padding: '0.6rem 0.75rem', fontWeight: 700, textTransform: 'capitalize' }}>
                      {(ord.orderStatus || '').replace('_', ' ')}
                    </td>
                    <td style={{ padding: '0.6rem 0.75rem' }}>
                      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(ord)}
                          className="btn-auth"
                          style={{ padding: '0.22rem 0.5rem', fontSize: '0.72rem' }}
                        >
                          Details
                        </button>
                        {nextStates.map((st) => (
                          <button
                            key={st}
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleStatusChange(ord.orderId, st)}
                            className="btn-auth"
                            style={{ padding: '0.22rem 0.5rem', fontSize: '0.72rem', textTransform: 'capitalize' }}
                          >
                            Mark {st}
                          </button>
                        ))}
                        {canRefund && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleRefund(ord.orderId)}
                            className="btn-auth"
                            style={{ padding: '0.22rem 0.5rem', fontSize: '0.72rem', color: '#1E40AF', borderColor: '#93C5FD' }}
                          >
                            Refund
                          </button>
                        )}
                        <Link
                          to={`/orders/${ord.orderId}`}
                          className="btn-auth"
                          style={{ padding: '0.22rem 0.5rem', fontSize: '0.72rem', textDecoration: 'none' }}
                        >
                          Receipt
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', alignItems: 'center' }}>
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage(p => Math.max(1, p - 1))}
            className="btn-auth"
            style={{ padding: '0.35rem 0.8rem', fontSize: '0.8rem' }}
          >
            &larr; Prev
          </button>
          <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>Page {page} of {totalPages}</span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            className="btn-auth"
            style={{ padding: '0.35rem 0.8rem', fontSize: '0.8rem' }}
          >
            Next &rarr;
          </button>
        </div>
      )}
    </div>
  );
}
