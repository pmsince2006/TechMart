import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api.js';

/**
 * Admin Global Inventory Management Panel
 * Simplified single global stock model: One product = one global stockQuantity.
 */
export default function AdminInventoryTab() {
  const [products, setProducts] = useState([]);
  const [stats, setStats] = useState({
    totalProducts: 0,
    configuredStockCount: 0,
    unconfiguredStockCount: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
    inStockCount: 0
  });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'low' | 'out'

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  // Inline / active stock editing state
  const [editingId, setEditingId] = useState(null);
  const [stockDraft, setStockDraft] = useState('');
  const [savingId, setSavingId] = useState(null);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ status: statusFilter });
      if (search.trim()) params.set('search', search.trim());
      const res = await api.get(`/api/admin/inventory?${params.toString()}`);
      if (res && res.success) {
        setProducts(res.products || []);
        if (res.stats) setStats(res.stats);
      }
    } catch (err) {
      setError(err.message || 'Failed to load global inventory.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const startEditStock = (prod) => {
    setError(null);
    setNotice(null);
    setEditingId(prod.id);
    setStockDraft(typeof prod.stockQuantity === 'number' ? String(prod.stockQuantity) : '0');
  };

  const handleSaveStock = async (prod) => {
    setError(null);
    setNotice(null);
    const parsed = Number(stockDraft);
    if (stockDraft === '' || !Number.isInteger(parsed) || parsed < 0) {
      setError('Stock quantity must be a non-negative whole number (0 or more).');
      return;
    }

    setSavingId(prod.id);
    try {
      const res = await api.put(`/api/admin/inventory/${prod.id}`, { stockQuantity: parsed });
      if (res && res.success) {
        setNotice(res.message || `Updated stock for "${prod.name}" to ${parsed}.`);
        setEditingId(null);
        await loadInventory();
      }
    } catch (err) {
      setError(err.message || 'Failed to update product stock.');
    } finally {
      setSavingId(null);
    }
  };

  const getStockBadge = (prod) => {
    const hasNumeric = typeof prod.stockQuantity === 'number';
    if ((hasNumeric && prod.stockQuantity <= 0) || prod.inStock === false) {
      return { label: 'Out of Stock', bg: '#FEE2E2', color: '#991B1B' };
    }
    if (hasNumeric && prod.stockQuantity <= 5) {
      return { label: 'Low Stock', bg: '#FEF3C7', color: '#92400E' };
    }
    return { label: 'In Stock', bg: '#DCFCE7', color: '#166534' };
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.25rem', margin: 0 }}>
            Global Product Inventory
          </h3>
          <p style={{ fontSize: '0.82rem', color: '#666', margin: '0.25rem 0 0' }}>
            Manage unified global stock quantities directly per product. Orders deduct and restore stock atomically.
          </p>
        </div>
        <button
          type="button"
          onClick={loadInventory}
          className="btn-auth"
          style={{ padding: '0.45rem 1rem', fontSize: '0.82rem' }}
        >
          Refresh Inventory
        </button>
      </div>

      {/* Global Inventory Summary Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: '0.85rem' }}>
        <div style={{ backgroundColor: 'var(--bg-subtle)', padding: '1rem', borderRadius: '4px', border: '1px solid #E8E8E6' }}>
          <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: '#666', fontWeight: 700 }}>Total Products</div>
          <div style={{ fontSize: '1.55rem', fontWeight: 700, marginTop: '0.2rem' }}>{stats.totalProducts}</div>
        </div>
        <div style={{ backgroundColor: 'var(--bg-subtle)', padding: '1rem', borderRadius: '4px', border: '1px solid #E8E8E6' }}>
          <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: '#666', fontWeight: 700 }}>Configured Stock</div>
          <div style={{ fontSize: '1.55rem', fontWeight: 700, marginTop: '0.2rem' }}>{stats.configuredStockCount}</div>
        </div>
        <div style={{ backgroundColor: '#FFFBEB', padding: '1rem', borderRadius: '4px', border: '1px solid #FDE68A' }}>
          <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: '#92400E', fontWeight: 700 }}>Low Stock (≤5)</div>
          <div style={{ fontSize: '1.55rem', fontWeight: 700, marginTop: '0.2rem', color: '#92400E' }}>{stats.lowStockCount}</div>
        </div>
        <div style={{ backgroundColor: '#FEF2F2', padding: '1rem', borderRadius: '4px', border: '1px solid #FECACA' }}>
          <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: '#991B1B', fontWeight: 700 }}>Out of Stock</div>
          <div style={{ fontSize: '1.55rem', fontWeight: 700, marginTop: '0.2rem', color: '#991B1B' }}>{stats.outOfStockCount}</div>
        </div>
        <div style={{ backgroundColor: '#F0FDF4', padding: '1rem', borderRadius: '4px', border: '1px solid #BBF7D0' }}>
          <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: '#166534', fontWeight: 700 }}>Global Status</div>
          <div style={{ fontSize: '1rem', fontWeight: 700, marginTop: '0.45rem', color: '#166534' }}>
            {stats.inStockCount} In Stock
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          type="text"
          placeholder="Search by product name or ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="filter-select"
          style={{ minWidth: '240px', flex: '1', padding: '0.48rem 0.75rem', fontSize: '0.84rem' }}
        />

        {[
          { id: 'all', label: 'All Products' },
          { id: 'low', label: 'Low Stock (≤5)' },
          { id: 'out', label: 'Out of Stock' }
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setStatusFilter(f.id)}
            className="btn-auth"
            style={{
              padding: '0.45rem 0.9rem',
              fontSize: '0.82rem',
              fontWeight: 600,
              backgroundColor: statusFilter === f.id ? '#0F0F0F' : '#FFFFFF',
              color: statusFilter === f.id ? '#FFFFFF' : '#0F0F0F',
              borderColor: '#0F0F0F'
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Feedback */}
      {error && (
        <div style={{ padding: '0.8rem 1rem', backgroundColor: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '6px', color: '#991B1B', fontSize: '0.85rem' }}>
          {error}
        </div>
      )}
      {notice && (
        <div style={{ padding: '0.8rem 1rem', backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: '6px', color: '#166534', fontSize: '0.85rem' }}>
          {notice}
        </div>
      )}

      {/* Inventory Table */}
      {loading ? (
        <p style={{ color: '#666' }}>Loading global inventory...</p>
      ) : products.length === 0 ? (
        <p style={{ color: '#666' }}>No products match your inventory filter.</p>
      ) : (
        <div style={{ overflowX: 'auto', border: '1px solid #E8E8E6', borderRadius: '6px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
            <thead>
              <tr style={{ backgroundColor: '#F9F9F8', borderBottom: '1px solid #E8E8E6', textAlign: 'left' }}>
                <th style={{ padding: '0.65rem 0.8rem' }}>Product</th>
                <th style={{ padding: '0.65rem 0.8rem' }}>Product ID</th>
                <th style={{ padding: '0.65rem 0.8rem' }}>Category</th>
                <th style={{ padding: '0.65rem 0.8rem' }}>Global Stock</th>
                <th style={{ padding: '0.65rem 0.8rem' }}>Status</th>
                <th style={{ padding: '0.65rem 0.8rem' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {products.map((prod) => {
                const badge = getStockBadge(prod);
                const isEditing = editingId === prod.id;
                const isSaving = savingId === prod.id;

                return (
                  <tr key={prod.id} style={{ borderBottom: '1px solid #F0F0EE' }}>
                    <td style={{ padding: '0.6rem 0.8rem', fontWeight: 600, color: '#0F0F0F' }}>
                      {prod.name}
                    </td>
                    <td style={{ padding: '0.6rem 0.8rem', fontFamily: 'monospace', fontSize: '0.76rem', color: '#555' }}>
                      {prod.id}
                    </td>
                    <td style={{ padding: '0.6rem 0.8rem' }}>
                      {prod.category}
                    </td>
                    <td style={{ padding: '0.6rem 0.8rem', fontWeight: 700 }}>
                      {isEditing ? (
                        <input
                          type="number"
                          min="0"
                          step="1"
                          aria-label={`Stock quantity for ${prod.name}`}
                          value={stockDraft}
                          onChange={(e) => setStockDraft(e.target.value)}
                          className="filter-select"
                          style={{ width: '90px', padding: '0.3rem 0.45rem', fontSize: '0.84rem' }}
                        />
                      ) : typeof prod.stockQuantity === 'number' ? (
                        <span>{prod.stockQuantity}</span>
                      ) : (
                        <span style={{ color: '#666', fontWeight: 500, fontSize: '0.78rem' }}>
                          {prod.inStock === false ? '0 (Manual Out)' : 'Unconfigured (In Stock)'}
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '0.6rem 0.8rem' }}>
                      <span style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        padding: '0.18rem 0.55rem',
                        borderRadius: '10px',
                        backgroundColor: badge.bg,
                        color: badge.color
                      }}>
                        {badge.label}
                      </span>
                    </td>
                    <td style={{ padding: '0.6rem 0.8rem' }}>
                      {isEditing ? (
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => handleSaveStock(prod)}
                            className="btn-auth btn-auth-primary"
                            style={{ padding: '0.26rem 0.65rem', fontSize: '0.75rem' }}
                          >
                            {isSaving ? 'Saving...' : 'Save'}
                          </button>
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => setEditingId(null)}
                            className="btn-auth"
                            style={{ padding: '0.26rem 0.6rem', fontSize: '0.75rem' }}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startEditStock(prod)}
                          className="btn-auth"
                          style={{ padding: '0.26rem 0.7rem', fontSize: '0.75rem' }}
                        >
                          Edit Stock
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
