import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api.js';

/**
 * Admin Customers Management Panel
 * Lists customer accounts safely (zero passwords/tokens exposed), supports search,
 * customer order history lookup, and safe activate/deactivate toggles.
 */
export default function AdminCustomersTab() {
  const [customers, setCustomers] = useState([]);
  const [totalCustomers, setTotalCustomers] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerOrders, setCustomerOrders] = useState([]);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const formatINR = (amt) => '₹' + Number(amt || 0).toLocaleString('en-IN');

  const loadCustomers = useCallback(async (targetPage = page) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(targetPage),
        limit: '10'
      });
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter !== 'all') params.set('status', statusFilter);

      const res = await api.get(`/api/admin/customers?${params.toString()}`);
      if (res && res.success) {
        setCustomers(res.customers || []);
        setTotalCustomers(res.total || 0);
        setPage(res.page || targetPage);
        setTotalPages(res.totalPages || 1);
      }
    } catch (err) {
      setError(err.message || 'Failed to load customer accounts.');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    loadCustomers(page);
  }, [loadCustomers, page]);

  const handleInspectCustomer = async (custId) => {
    setDetailsLoading(true);
    setError(null);
    try {
      const res = await api.get(`/api/admin/customers/${custId}`);
      if (res && res.success) {
        setSelectedCustomer(res.customer);
        setCustomerOrders(res.orders || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to load customer details.');
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleToggleStatus = async (cust) => {
    setNotice(null);
    setError(null);
    try {
      const res = await api.patch(`/api/admin/customers/${cust.id}/status`, {
        isActive: !cust.isActive
      });
      if (res && res.success) {
        setNotice(res.message);
        await loadCustomers(page);
        if (selectedCustomer && selectedCustomer.id === cust.id) {
          setSelectedCustomer({ ...selectedCustomer, isActive: !cust.isActive });
        }
      }
    } catch (err) {
      setError(err.message || 'Failed to update customer status.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.25rem', margin: 0 }}>
            Customer Accounts ({totalCustomers})
          </h3>
          <p style={{ fontSize: '0.8rem', color: '#666', margin: '0.2rem 0 0' }}>
            View customer order summaries and safely manage customer account active status.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search name, email, or ID..."
            className="filter-select"
            style={{ padding: '0.4rem 0.65rem', fontSize: '0.82rem' }}
          />
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="filter-select"
            style={{ padding: '0.4rem 0.65rem', fontSize: '0.82rem' }}
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Deactivated Only</option>
          </select>
        </div>
      </div>

      {error && (
        <div style={{ padding: '0.85rem 1rem', backgroundColor: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '6px', color: '#991B1B', fontSize: '0.86rem' }}>
          {error}
        </div>
      )}
      {notice && (
        <div style={{ padding: '0.85rem 1rem', backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: '6px', color: '#166534', fontSize: '0.86rem' }}>
          {notice}
        </div>
      )}

      {/* Selected Customer Order History Panel */}
      {(detailsLoading || selectedCustomer) && (
        <div style={{
          border: '1px solid #0F0F0F',
          borderRadius: '6px',
          padding: '1.25rem',
          backgroundColor: '#F9F9F8'
        }}>
          {detailsLoading ? (
            <p style={{ margin: 0, color: '#666' }}>Loading customer order history...</p>
          ) : selectedCustomer && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1rem' }}>
                    {selectedCustomer.name} ({selectedCustomer.email})
                  </h4>
                  <span style={{ fontSize: '0.75rem', color: '#666', fontFamily: 'monospace' }}>
                    ID: {selectedCustomer.id} · Joined: {new Date(selectedCustomer.createdAt).toLocaleDateString('en-IN')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCustomer(null)}
                  className="btn-auth"
                  style={{ padding: '0.3rem 0.75rem', fontSize: '0.78rem' }}
                >
                  Close
                </button>
              </div>

              {customerOrders.length === 0 ? (
                <p style={{ fontSize: '0.82rem', color: '#666', margin: 0 }}>This customer has not placed any orders yet.</p>
              ) : (
                <div style={{ overflowX: 'auto', border: '1px solid #E8E8E6', borderRadius: '4px', backgroundColor: '#FFF' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#F3F3F1', borderBottom: '1px solid #E8E8E6', textAlign: 'left' }}>
                        <th style={{ padding: '0.5rem 0.65rem' }}>Order ID</th>
                        <th style={{ padding: '0.5rem 0.65rem' }}>Date</th>
                        <th style={{ padding: '0.5rem 0.65rem' }}>Total</th>
                        <th style={{ padding: '0.5rem 0.65rem' }}>Order Status</th>
                        <th style={{ padding: '0.5rem 0.65rem' }}>Payment</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customerOrders.map((o) => (
                        <tr key={o.orderId} style={{ borderBottom: '1px solid #F0F0EE' }}>
                          <td style={{ padding: '0.45rem 0.65rem', fontFamily: 'monospace' }}>
                            <Link to={`/orders/${o.orderId}`}>{o.orderId}</Link>
                          </td>
                          <td style={{ padding: '0.45rem 0.65rem' }}>{new Date(o.createdAt).toLocaleDateString('en-IN')}</td>
                          <td style={{ padding: '0.45rem 0.65rem', fontWeight: 700 }}>{formatINR(o.totalAmount)}</td>
                          <td style={{ padding: '0.45rem 0.65rem', textTransform: 'capitalize' }}>{(o.orderStatus || '').replace('_', ' ')}</td>
                          <td style={{ padding: '0.45rem 0.65rem', textTransform: 'capitalize' }}>{o.paymentProvider} • {(o.paymentStatus || '').replace('_', ' ')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {loading ? (
        <p style={{ color: '#666' }}>Loading customer accounts...</p>
      ) : customers.length === 0 ? (
        <p style={{ color: '#666' }}>No customer accounts match your query.</p>
      ) : (
        <div style={{ overflowX: 'auto', border: '1px solid #E8E8E6', borderRadius: '6px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
            <thead>
              <tr style={{ backgroundColor: '#F9F9F8', borderBottom: '1px solid #E8E8E6', textAlign: 'left' }}>
                <th style={{ padding: '0.6rem 0.75rem' }}>Customer</th>
                <th style={{ padding: '0.6rem 0.75rem' }}>Email</th>
                <th style={{ padding: '0.6rem 0.75rem' }}>Orders</th>
                <th style={{ padding: '0.6rem 0.75rem' }}>Total Spend</th>
                <th style={{ padding: '0.6rem 0.75rem' }}>Account Status</th>
                <th style={{ padding: '0.6rem 0.75rem' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id} style={{ borderBottom: '1px solid #F0F0EE' }}>
                  <td style={{ padding: '0.6rem 0.75rem' }}>
                    <div style={{ fontWeight: 600 }}>{c.name}</div>
                    <div style={{ fontSize: '0.72rem', color: '#777', fontFamily: 'monospace' }}>{c.id}</div>
                  </td>
                  <td style={{ padding: '0.6rem 0.75rem' }}>{c.email}</td>
                  <td style={{ padding: '0.6rem 0.75rem', fontWeight: 600 }}>{c.orderCount}</td>
                  <td style={{ padding: '0.6rem 0.75rem', fontWeight: 700 }}>{formatINR(c.totalSpent)}</td>
                  <td style={{ padding: '0.6rem 0.75rem' }}>
                    <span style={{
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      padding: '0.15rem 0.5rem',
                      borderRadius: '10px',
                      backgroundColor: c.isActive ? '#DCFCE7' : '#FEE2E2',
                      color: c.isActive ? '#166534' : '#991B1B'
                    }}>
                      {c.isActive ? 'Active' : 'Deactivated'}
                    </span>
                  </td>
                  <td style={{ padding: '0.6rem 0.75rem' }}>
                    <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => handleInspectCustomer(c.id)}
                        className="btn-auth"
                        style={{ padding: '0.24rem 0.55rem', fontSize: '0.74rem' }}
                      >
                        View Orders
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(c)}
                        className="btn-auth"
                        style={{ padding: '0.24rem 0.55rem', fontSize: '0.74rem' }}
                      >
                        {c.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', alignItems: 'center' }}>
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="btn-auth"
            style={{ padding: '0.35rem 0.85rem', fontSize: '0.8rem' }}
          >
            &larr; Prev
          </button>
          <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>Page {page} of {totalPages}</span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="btn-auth"
            style={{ padding: '0.35rem 0.85rem', fontSize: '0.8rem' }}
          >
            Next &rarr;
          </button>
        </div>
      )}
    </div>
  );
}
