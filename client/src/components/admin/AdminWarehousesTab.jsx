import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api.js';

const EMPTY_WH_FORM = {
  warehouseId: '',
  warehouseName: '',
  city: '',
  state: '',
  country: 'India',
  fullAddress: '',
  postalCode: '',
  latitude: '',
  longitude: '',
  processingTimeHours: '24',
  isActive: true
};

/**
 * Admin Warehouses, Stock Matrix & Reservations Management Panel
 */
export default function AdminWarehousesTab() {
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [lowStockProducts, setLowStockProducts] = useState([]);
  const [outOfStockProducts, setOutOfStockProducts] = useState([]);
  const [unconfiguredProducts, setUnconfiguredProducts] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  // Create / Edit / Delete Warehouse State
  const [showCreateWh, setShowCreateWh] = useState(false);
  const [createWhForm, setCreateWhForm] = useState(EMPTY_WH_FORM);
  const [creatingWh, setCreatingWh] = useState(false);
  const [editingWh, setEditingWh] = useState(null);
  const [deleteWhTarget, setDeleteWhTarget] = useState(null);

  // Selected product inventory editor
  const [editingProd, setEditingProd] = useState(null);
  const [stockDraft, setStockDraft] = useState({});

  // Stock Matrix Filters & Pagination
  const [stockFilter, setStockFilter] = useState('all'); // 'all' | 'low' | 'out' | 'unconfigured' | 'unavailable_at_wh'
  const [selectedWhId, setSelectedWhId] = useState('all');
  const [productSearch, setProductSearch] = useState('');
  const [matrixPage, setMatrixPage] = useState(1);
  const MATRIX_PAGE_SIZE = 15;

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [invRes, resvRes] = await Promise.all([
        api.get('/api/warehouses/inventory?lowStockThreshold=5'),
        api.get('/api/warehouses/reservations?limit=25')
      ]);

      if (invRes && invRes.success) {
        setWarehouses(invRes.warehouses || []);
        setProducts(invRes.products || []);
        setLowStockProducts(invRes.lowStockProducts || []);
        setOutOfStockProducts(invRes.outOfStockProducts || []);
        setUnconfiguredProducts(invRes.unconfiguredProducts || []);
      }
      if (resvRes && resvRes.success) {
        setReservations(resvRes.reservations || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to load warehouse and inventory data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateWarehouse = async (e) => {
    e.preventDefault();
    if (creatingWh) return;
    setNotice(null);
    setError(null);

    if (!createWhForm.warehouseName.trim() || !createWhForm.city.trim() || !createWhForm.state.trim()) {
      setError('Warehouse Name, City, and State are required.');
      return;
    }

    setCreatingWh(true);
    try {
      const payload = {
        warehouseId: createWhForm.warehouseId.trim() || undefined,
        warehouseName: createWhForm.warehouseName.trim(),
        city: createWhForm.city.trim(),
        state: createWhForm.state.trim(),
        country: createWhForm.country.trim() || 'India',
        fullAddress: createWhForm.fullAddress.trim() || undefined,
        postalCode: createWhForm.postalCode.trim() || null,
        latitude: createWhForm.latitude === '' ? null : Number(createWhForm.latitude),
        longitude: createWhForm.longitude === '' ? null : Number(createWhForm.longitude),
        processingTimeHours: Number(createWhForm.processingTimeHours) || 24,
        isActive: Boolean(createWhForm.isActive)
      };

      const res = await api.post('/api/warehouses', payload);
      if (res && res.success) {
        setNotice(res.message);
        setCreateWhForm(EMPTY_WH_FORM);
        setShowCreateWh(false);
        await loadData();
      }
    } catch (err) {
      setError(err.message || 'Failed to create warehouse.');
    } finally {
      setCreatingWh(false);
    }
  };

  const handleToggleWarehouseStatus = async (wh) => {
    setNotice(null);
    setError(null);
    try {
      const res = await api.patch(`/api/warehouses/${wh.warehouseId}/status`, {
        isActive: !wh.isActive
      });
      if (res && res.success) {
        setNotice(res.message);
        await loadData();
      }
    } catch (err) {
      setError(err.message || 'Failed to toggle warehouse status.');
    }
  };

  const handleDeleteWarehouse = async () => {
    if (!deleteWhTarget) return;
    setNotice(null);
    setError(null);
    try {
      const res = await api.delete(`/api/warehouses/${deleteWhTarget.warehouseId}`);
      if (res && res.success) {
        setNotice(res.message);
        setDeleteWhTarget(null);
        await loadData();
      }
    } catch (err) {
      setError(err.message || 'Could not delete warehouse.');
      setDeleteWhTarget(null);
    }
  };

  const handleSaveWarehouse = async (e) => {
    e.preventDefault();
    if (!editingWh) return;
    setNotice(null);
    setError(null);
    try {
      const payload = {
        warehouseName: editingWh.warehouseName,
        city: editingWh.city,
        state: editingWh.state,
        country: editingWh.country,
        fullAddress: editingWh.fullAddress,
        postalCode: editingWh.postalCode || null,
        latitude: editingWh.latitude === '' || editingWh.latitude === null ? null : Number(editingWh.latitude),
        longitude: editingWh.longitude === '' || editingWh.longitude === null ? null : Number(editingWh.longitude),
        processingTimeHours: Number(editingWh.processingTimeHours)
      };
      const res = await api.put(`/api/warehouses/${editingWh.warehouseId}`, payload);
      if (res && res.success) {
        setNotice(res.message);
        setEditingWh(null);
        await loadData();
      }
    } catch (err) {
      setError(err.message || 'Failed to update warehouse.');
    }
  };

  const openStockEditor = (prod) => {
    const initial = {};
    warehouses.forEach((wh) => {
      const entry = (prod.warehouseInventory || []).find((w) => w.warehouseId === wh.warehouseId);
      initial[wh.warehouseId] = entry ? entry.available : 0;
    });
    setStockDraft(initial);
    setEditingProd(prod);
  };

  const handleSaveStock = async (e) => {
    e.preventDefault();
    if (!editingProd) return;
    setNotice(null);
    setError(null);
    try {
      const entries = warehouses.map((wh) => {
        const val = parseInt(stockDraft[wh.warehouseId], 10);
        if (isNaN(val) || val < 0) {
          throw new Error(`Available stock for ${wh.city} must be a non-negative integer.`);
        }
        return {
          warehouseId: wh.warehouseId,
          available: val
        };
      });
      const res = await api.put(`/api/warehouses/inventory/${editingProd.id}`, {
        warehouseInventory: entries
      });
      if (res && res.success) {
        setNotice(res.message);
        setEditingProd(null);
        await loadData();
      }
    } catch (err) {
      setError(err.message || 'Failed to update product inventory.');
    }
  };

  const filteredProducts = products.filter((p) => {
    const q = productSearch.trim().toLowerCase();
    if (q) {
      const matchName = (p.name || '').toLowerCase().includes(q);
      const matchId = (p.id || '').toLowerCase().includes(q);
      if (!matchName && !matchId) return false;
    }

    const inv = Array.isArray(p.warehouseInventory) ? p.warehouseInventory : [];
    const totalAvail = inv.reduce((s, w) => s + (Number(w.available) || 0), 0);

    if (selectedWhId !== 'all') {
      const entry = inv.find((w) => w.warehouseId === selectedWhId);
      const whAvail = entry ? Number(entry.available) || 0 : 0;
      if (stockFilter === 'unavailable_at_wh') return !entry || whAvail === 0;
      if (stockFilter === 'low') return entry && whAvail > 0 && whAvail <= 5;
      if (stockFilter === 'out') return !entry || whAvail === 0;
      if (stockFilter === 'unconfigured') return inv.length === 0;
      return true;
    }

    if (stockFilter === 'low') return inv.length > 0 && totalAvail > 0 && totalAvail <= 5;
    if (stockFilter === 'out') return inv.length > 0 && totalAvail === 0;
    if (stockFilter === 'unconfigured') return inv.length === 0;
    return true;
  });

  const matrixTotalPages = Math.ceil(filteredProducts.length / MATRIX_PAGE_SIZE) || 1;
  const safeMatrixPage = Math.min(matrixPage, matrixTotalPages);
  const paginatedProducts = filteredProducts.slice(
    (safeMatrixPage - 1) * MATRIX_PAGE_SIZE,
    safeMatrixPage * MATRIX_PAGE_SIZE
  );

  const visibleWarehouses = selectedWhId === 'all'
    ? warehouses
    : warehouses.filter((w) => w.warehouseId === selectedWhId);

  if (loading) {
    return <p style={{ color: '#666', padding: '1.5rem 0' }}>Loading warehouses, stock & reservations...</p>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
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

      {/* 1. Fulfillment Warehouses */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.25rem', margin: 0 }}>
            Regional Fulfillment Warehouses ({warehouses.length})
          </h3>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={loadData}
              className="btn-auth"
              style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
            >
              Refresh
            </button>
            <button
              type="button"
              onClick={() => { setShowCreateWh((prev) => !prev); setEditingWh(null); setError(null); }}
              className="btn-auth btn-auth-primary"
              style={{ padding: '0.4rem 0.9rem', fontSize: '0.8rem', fontWeight: 600 }}
            >
              {showCreateWh ? 'Close Form' : '+ Add Warehouse'}
            </button>
          </div>
        </div>

        {/* Create Warehouse Form */}
        {showCreateWh && (
          <form onSubmit={handleCreateWarehouse} style={{
            border: '1px solid #0F0F0F',
            borderRadius: '6px',
            padding: '1.25rem',
            backgroundColor: '#F9F9F8',
            marginBottom: '1rem'
          }}>
            <h4 style={{ margin: '0 0 0.9rem', fontSize: '1rem' }}>Create New Warehouse</h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.75rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Warehouse Name *</label>
                <input
                  type="text"
                  required
                  value={createWhForm.warehouseName}
                  onChange={(e) => setCreateWhForm({ ...createWhForm, warehouseName: e.target.value })}
                  className="filter-select"
                  style={{ width: '100%', padding: '0.45rem' }}
                  placeholder="e.g. TechMart Bengaluru Hub"
                />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Identifier (optional)</label>
                <input
                  type="text"
                  value={createWhForm.warehouseId}
                  onChange={(e) => setCreateWhForm({ ...createWhForm, warehouseId: e.target.value })}
                  className="filter-select"
                  style={{ width: '100%', padding: '0.45rem' }}
                  placeholder="e.g. wh_bengaluru"
                />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>City *</label>
                <input
                  type="text"
                  required
                  value={createWhForm.city}
                  onChange={(e) => setCreateWhForm({ ...createWhForm, city: e.target.value })}
                  className="filter-select"
                  style={{ width: '100%', padding: '0.45rem' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>State *</label>
                <input
                  type="text"
                  required
                  value={createWhForm.state}
                  onChange={(e) => setCreateWhForm({ ...createWhForm, state: e.target.value })}
                  className="filter-select"
                  style={{ width: '100%', padding: '0.45rem' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Country</label>
                <input
                  type="text"
                  value={createWhForm.country}
                  onChange={(e) => setCreateWhForm({ ...createWhForm, country: e.target.value })}
                  className="filter-select"
                  style={{ width: '100%', padding: '0.45rem' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Postal / PIN Code</label>
                <input
                  type="text"
                  value={createWhForm.postalCode}
                  onChange={(e) => setCreateWhForm({ ...createWhForm, postalCode: e.target.value })}
                  className="filter-select"
                  style={{ width: '100%', padding: '0.45rem' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Latitude (optional)</label>
                <input
                  type="number"
                  step="any"
                  value={createWhForm.latitude}
                  onChange={(e) => setCreateWhForm({ ...createWhForm, latitude: e.target.value })}
                  className="filter-select"
                  style={{ width: '100%', padding: '0.45rem' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Longitude (optional)</label>
                <input
                  type="number"
                  step="any"
                  value={createWhForm.longitude}
                  onChange={(e) => setCreateWhForm({ ...createWhForm, longitude: e.target.value })}
                  className="filter-select"
                  style={{ width: '100%', padding: '0.45rem' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Processing Hours</label>
                <input
                  type="number"
                  min="0"
                  value={createWhForm.processingTimeHours}
                  onChange={(e) => setCreateWhForm({ ...createWhForm, processingTimeHours: e.target.value })}
                  className="filter-select"
                  style={{ width: '100%', padding: '0.45rem' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Full Address</label>
                <input
                  type="text"
                  value={createWhForm.fullAddress}
                  onChange={(e) => setCreateWhForm({ ...createWhForm, fullAddress: e.target.value })}
                  className="filter-select"
                  style={{ width: '100%', padding: '0.45rem' }}
                  placeholder="Verified address or placeholder..."
                />
              </div>
            </div>
            <div style={{ marginTop: '0.85rem', display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
              <label style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <input
                  type="checkbox"
                  checked={createWhForm.isActive}
                  onChange={(e) => setCreateWhForm({ ...createWhForm, isActive: e.target.checked })}
                />
                Active
              </label>
              <button type="submit" disabled={creatingWh} className="btn-auth btn-auth-primary" style={{ padding: '0.45rem 1rem', fontSize: '0.82rem' }}>
                {creatingWh ? 'Creating...' : 'Create Warehouse'}
              </button>
            </div>
          </form>
        )}

        {/* Delete Warehouse Confirmation */}
        {deleteWhTarget && (
          <div style={{
            padding: '1rem',
            backgroundColor: '#FEF2F2',
            border: '1.5px solid #DC2626',
            borderRadius: '6px',
            marginBottom: '1rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}>
            <div style={{ fontSize: '0.84rem', color: '#7F1D1D' }}>
              <strong>Confirm Warehouse Deletion:</strong> Delete <strong>{deleteWhTarget.warehouseName}</strong> (<code>{deleteWhTarget.warehouseId}</code>)?
              Warehouses linked to existing orders, active reservations, or non-zero stock cannot be deleted and should be deactivated instead.
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                onClick={handleDeleteWarehouse}
                className="btn-auth"
                style={{ padding: '0.35rem 0.85rem', fontSize: '0.8rem', backgroundColor: '#DC2626', color: '#FFF', borderColor: '#DC2626' }}
              >
                Delete Warehouse
              </button>
              <button
                type="button"
                onClick={() => setDeleteWhTarget(null)}
                className="btn-auth"
                style={{ padding: '0.35rem 0.85rem', fontSize: '0.8rem' }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {warehouses.length === 0 ? (
          <div style={{ padding: '1rem', backgroundColor: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '6px', fontSize: '0.85rem', color: '#92400E' }}>
            No warehouses configured yet. Click <strong>+ Add Warehouse</strong> above or run <code>node backend/scripts/seedWarehouses.js --execute</code> to initialize Delhi, Hyderabad, and Kolkata hubs.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
            {warehouses.map((wh) => (
              <div key={wh.warehouseId} style={{
                border: '1px solid #E8E8E6',
                borderRadius: '6px',
                padding: '1.15rem',
                backgroundColor: wh.isActive ? '#FFFFFF' : '#F9F9F8'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <strong style={{ fontSize: '0.95rem' }}>{wh.city} Hub</strong>
                  <span style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    padding: '0.15rem 0.5rem',
                    borderRadius: '10px',
                    backgroundColor: wh.isActive ? '#DCFCE7' : '#FEE2E2',
                    color: wh.isActive ? '#166534' : '#991B1B'
                  }}>
                    {wh.isActive ? 'ACTIVE' : 'INACTIVE'}
                  </span>
                </div>
                <div style={{ fontSize: '0.8rem', color: '#555', lineHeight: 1.5, marginBottom: '0.75rem' }}>
                  <div><strong>ID:</strong> <code>{wh.warehouseId}</code></div>
                  <div><strong>Name:</strong> {wh.warehouseName}</div>
                  <div><strong>Address:</strong> {wh.fullAddress}</div>
                  <div><strong>PIN:</strong> {wh.postalCode || 'Not set'}</div>
                  <div>
                    <strong>Coordinates:</strong>{' '}
                    {wh.coordinatesConfigured
                      ? `${wh.latitude}, ${wh.longitude} (Configured)`
                      : 'Unset (Uses city-level Haversine centroid)'}
                  </div>
                  <div><strong>Processing:</strong> {wh.processingTimeHours}h</div>
                </div>
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => { setEditingWh({ ...wh }); setShowCreateWh(false); }}
                    className="btn-auth"
                    style={{ padding: '0.32rem 0.7rem', fontSize: '0.76rem' }}
                  >
                    Edit Details
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleWarehouseStatus(wh)}
                    className="btn-auth"
                    style={{ padding: '0.32rem 0.7rem', fontSize: '0.76rem' }}
                  >
                    {wh.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteWhTarget(wh)}
                    className="btn-auth"
                    style={{ padding: '0.32rem 0.7rem', fontSize: '0.76rem', color: '#991B1B', borderColor: '#FCA5A5' }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Warehouse Form */}
      {editingWh && (
        <form onSubmit={handleSaveWarehouse} style={{
          border: '1px solid #0F0F0F',
          borderRadius: '6px',
          padding: '1.25rem',
          backgroundColor: '#F9F9F8'
        }}>
          <h4 style={{ margin: '0 0 1rem', fontSize: '1rem' }}>Configure Warehouse: {editingWh.warehouseId}</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Warehouse Name</label>
              <input
                type="text"
                value={editingWh.warehouseName}
                onChange={(e) => setEditingWh({ ...editingWh, warehouseName: e.target.value })}
                className="filter-select"
                style={{ width: '100%', padding: '0.45rem' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>City</label>
              <input
                type="text"
                value={editingWh.city}
                onChange={(e) => setEditingWh({ ...editingWh, city: e.target.value })}
                className="filter-select"
                style={{ width: '100%', padding: '0.45rem' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>State</label>
              <input
                type="text"
                value={editingWh.state}
                onChange={(e) => setEditingWh({ ...editingWh, state: e.target.value })}
                className="filter-select"
                style={{ width: '100%', padding: '0.45rem' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>PIN Code</label>
              <input
                type="text"
                value={editingWh.postalCode || ''}
                onChange={(e) => setEditingWh({ ...editingWh, postalCode: e.target.value })}
                className="filter-select"
                style={{ width: '100%', padding: '0.45rem' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Latitude</label>
              <input
                type="number"
                step="any"
                value={editingWh.latitude ?? ''}
                onChange={(e) => setEditingWh({ ...editingWh, latitude: e.target.value })}
                className="filter-select"
                style={{ width: '100%', padding: '0.45rem' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Longitude</label>
              <input
                type="number"
                step="any"
                value={editingWh.longitude ?? ''}
                onChange={(e) => setEditingWh({ ...editingWh, longitude: e.target.value })}
                className="filter-select"
                style={{ width: '100%', padding: '0.45rem' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Processing Time (Hours)</label>
              <input
                type="number"
                value={editingWh.processingTimeHours}
                onChange={(e) => setEditingWh({ ...editingWh, processingTimeHours: e.target.value })}
                className="filter-select"
                style={{ width: '100%', padding: '0.45rem' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Full Street Address</label>
              <input
                type="text"
                value={editingWh.fullAddress}
                onChange={(e) => setEditingWh({ ...editingWh, fullAddress: e.target.value })}
                className="filter-select"
                style={{ width: '100%', padding: '0.45rem' }}
              />
            </div>
          </div>
          <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
            <button type="submit" className="btn-auth btn-auth-primary" style={{ padding: '0.45rem 1rem', fontSize: '0.82rem' }}>
              Save Warehouse
            </button>
            <button type="button" onClick={() => setEditingWh(null)} className="btn-auth" style={{ padding: '0.45rem 1rem', fontSize: '0.82rem' }}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* 2. Low-Stock, Out-of-Stock & Unconfigured Quick Alerts */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '1rem' }}>
        <div style={{ padding: '1rem', borderRadius: '6px', backgroundColor: '#FFFBEB', border: '1px solid #FDE68A' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#92400E', textTransform: 'uppercase' }}>Low-Stock Products (&le; 5 units)</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#92400E', marginTop: '0.25rem' }}>{lowStockProducts.length}</div>
        </div>
        <div style={{ padding: '1rem', borderRadius: '6px', backgroundColor: '#FEF2F2', border: '1px solid #FECACA' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#991B1B', textTransform: 'uppercase' }}>Out-of-Stock (Configured)</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#991B1B', marginTop: '0.25rem' }}>{outOfStockProducts.length}</div>
        </div>
        <div style={{ padding: '1rem', borderRadius: '6px', backgroundColor: '#F3F4F6', border: '1px solid #E5E7EB' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#374151', textTransform: 'uppercase' }}>Unconfigured (Global Stock Only)</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#111827', marginTop: '0.25rem' }}>{unconfiguredProducts.length}</div>
        </div>
        <div style={{ padding: '1rem', borderRadius: '6px', backgroundColor: '#F3F4F6', border: '1px solid #E5E7EB' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#374151', textTransform: 'uppercase' }}>Active Reservations</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#111827', marginTop: '0.25rem' }}>
            {reservations.filter(r => r.status === 'active').length}
          </div>
        </div>
      </div>

      {/* Edit Product Warehouse Stock Panel */}
      {editingProd && (
        <form onSubmit={handleSaveStock} style={{
          border: '1px solid #0F0F0F',
          borderRadius: '6px',
          padding: '1.25rem',
          backgroundColor: '#F9F9F8'
        }}>
          <h4 style={{ margin: '0 0 0.75rem', fontSize: '1rem' }}>
            Update Warehouse Stock: {editingProd.name} (<code>{editingProd.id}</code>)
          </h4>
          <p style={{ fontSize: '0.76rem', color: '#666', margin: '0 0 0.75rem' }}>
            Reserved units held by pending online checkouts are preserved automatically and cannot be overwritten.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
            {warehouses.map((wh) => {
              const existingEntry = (editingProd.warehouseInventory || []).find(w => w.warehouseId === wh.warehouseId);
              return (
                <div key={wh.warehouseId}>
                  <label style={{ fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: '0.25rem' }}>
                    {wh.city} Available (Reserved: {existingEntry?.reserved || 0})
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={stockDraft[wh.warehouseId] ?? 0}
                    onChange={(e) => setStockDraft({ ...stockDraft, [wh.warehouseId]: e.target.value })}
                    className="filter-select"
                    style={{ width: '100%', padding: '0.45rem' }}
                  />
                </div>
              );
            })}
          </div>
          <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
            <button type="submit" className="btn-auth btn-auth-primary" style={{ padding: '0.45rem 1rem', fontSize: '0.82rem' }}>
              Update Stock
            </button>
            <button type="button" onClick={() => setEditingProd(null)} className="btn-auth" style={{ padding: '0.45rem 1rem', fontSize: '0.82rem' }}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* 3. Warehouse Product Inventory Matrix */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.75rem' }}>
          <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.25rem', margin: 0 }}>
            Product Stock Matrix ({filteredProducts.length})
          </h3>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              type="text"
              value={productSearch}
              onChange={(e) => { setProductSearch(e.target.value); setMatrixPage(1); }}
              placeholder="Search product name or ID..."
              className="filter-select"
              style={{ padding: '0.35rem 0.65rem', fontSize: '0.78rem' }}
            />
            <select
              value={selectedWhId}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedWhId(val);
                if (val === 'all' && stockFilter === 'unavailable_at_wh') {
                  setStockFilter('all');
                }
                setMatrixPage(1);
              }}
              className="filter-select"
              style={{ padding: '0.35rem 0.65rem', fontSize: '0.78rem' }}
            >
              <option value="all">All Warehouses</option>
              {warehouses.map((w) => (
                <option key={w.warehouseId} value={w.warehouseId}>{w.city} ({w.warehouseId})</option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
          {[
            { id: 'all', label: 'All Products' },
            { id: 'low', label: 'Low Stock (<=5)' },
            { id: 'out', label: 'Out of Stock' },
            { id: 'unconfigured', label: 'Unconfigured' },
            ...(selectedWhId !== 'all' ? [{ id: 'unavailable_at_wh', label: 'Unavailable at Selected Hub' }] : [])
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => { setStockFilter(tab.id); setMatrixPage(1); }}
              className="btn-auth"
              style={{
                padding: '0.3rem 0.7rem',
                fontSize: '0.76rem',
                backgroundColor: stockFilter === tab.id ? '#0F0F0F' : '#FFFFFF',
                color: stockFilter === tab.id ? '#FFFFFF' : '#111'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{ overflowX: 'auto', border: '1px solid #E8E8E6', borderRadius: '6px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
            <thead>
              <tr style={{ backgroundColor: '#F9F9F8', borderBottom: '1px solid #E8E8E6', textAlign: 'left' }}>
                <th style={{ padding: '0.65rem 0.75rem' }}>Product</th>
                {visibleWarehouses.map(wh => (
                  <th key={wh.warehouseId} style={{ padding: '0.65rem 0.75rem' }}>{wh.city} (Avail / Rsv / Total)</th>
                ))}
                <th style={{ padding: '0.65rem 0.75rem' }}>Overall</th>
                <th style={{ padding: '0.65rem 0.75rem' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {paginatedProducts.map((prod) => (
                <tr key={prod.id} style={{ borderBottom: '1px solid #F0F0EE' }}>
                  <td style={{ padding: '0.6rem 0.75rem' }}>
                    <div style={{ fontWeight: 600 }}>{prod.name}</div>
                    <div style={{ fontSize: '0.72rem', color: '#777' }}>{prod.id} • {prod.category}</div>
                  </td>
                  {visibleWarehouses.map((wh) => {
                    const entry = (prod.warehouseInventory || []).find(w => w.warehouseId === wh.warehouseId);
                    const totalQty = entry ? (Number(entry.available) || 0) + (Number(entry.reserved) || 0) : 0;
                    return (
                      <td key={wh.warehouseId} style={{ padding: '0.6rem 0.75rem' }}>
                        {entry ? (
                          <span>
                            <strong>{entry.available}</strong>
                            <span style={{ color: '#666', fontSize: '0.74rem' }}> / {entry.reserved} / {totalQty}</span>
                          </span>
                        ) : (
                          <span style={{ color: '#999' }}>Not stocked</span>
                        )}
                      </td>
                    );
                  })}
                  <td style={{ padding: '0.6rem 0.75rem' }}>
                    <span style={{
                      fontWeight: 700,
                      color: prod.inStock ? '#166534' : '#991B1B'
                    }}>
                      {prod.inStock ? 'In Stock' : 'Out'}
                    </span>
                  </td>
                  <td style={{ padding: '0.6rem 0.75rem' }}>
                    <button
                      type="button"
                      disabled={warehouses.length === 0}
                      onClick={() => openStockEditor(prod)}
                      className="btn-auth"
                      style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }}
                    >
                      Edit Stock
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {matrixTotalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', alignItems: 'center', marginTop: '0.85rem' }}>
            <button
              type="button"
              disabled={safeMatrixPage <= 1}
              onClick={() => setMatrixPage((p) => Math.max(1, p - 1))}
              className="btn-auth"
              style={{ padding: '0.3rem 0.75rem', fontSize: '0.78rem' }}
            >
              &larr; Prev
            </button>
            <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Page {safeMatrixPage} of {matrixTotalPages}</span>
            <button
              type="button"
              disabled={safeMatrixPage >= matrixTotalPages}
              onClick={() => setMatrixPage((p) => Math.min(matrixTotalPages, p + 1))}
              className="btn-auth"
              style={{ padding: '0.3rem 0.75rem', fontSize: '0.78rem' }}
            >
              Next &rarr;
            </button>
          </div>
        )}
      </div>

      {/* 4. Inventory Reservations */}
      <div>
        <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.25rem', marginBottom: '0.75rem' }}>
          Recent Inventory Reservations ({reservations.length})
        </h3>
        {reservations.length === 0 ? (
          <p style={{ fontSize: '0.85rem', color: '#666' }}>No warehouse inventory reservations recorded yet.</p>
        ) : (
          <div style={{ overflowX: 'auto', border: '1px solid #E8E8E6', borderRadius: '6px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
              <thead>
                <tr style={{ backgroundColor: '#F9F9F8', borderBottom: '1px solid #E8E8E6', textAlign: 'left' }}>
                  <th style={{ padding: '0.6rem 0.75rem' }}>Reservation ID</th>
                  <th style={{ padding: '0.6rem 0.75rem' }}>Order ID</th>
                  <th style={{ padding: '0.6rem 0.75rem' }}>Warehouse</th>
                  <th style={{ padding: '0.6rem 0.75rem' }}>Items</th>
                  <th style={{ padding: '0.6rem 0.75rem' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {reservations.map((r) => (
                  <tr key={r.reservationId} style={{ borderBottom: '1px solid #F0F0EE' }}>
                    <td style={{ padding: '0.55rem 0.75rem', fontFamily: 'monospace' }}>{r.reservationId}</td>
                    <td style={{ padding: '0.55rem 0.75rem', fontFamily: 'monospace' }}>{r.orderId}</td>
                    <td style={{ padding: '0.55rem 0.75rem' }}>{r.warehouseId}</td>
                    <td style={{ padding: '0.55rem 0.75rem' }}>
                      {r.items?.map(i => `${i.productId}×${i.quantity}`).join(', ')}
                    </td>
                    <td style={{ padding: '0.55rem 0.75rem', textTransform: 'uppercase', fontWeight: 700 }}>
                      {r.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
