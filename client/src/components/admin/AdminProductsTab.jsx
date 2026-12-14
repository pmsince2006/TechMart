import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api.js';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const CATEGORIES = ['Electronics', 'Fashion', 'Home & Kitchen', 'Beauty & Personal Care'];

const EMPTY_CREATE_FORM = {
  name: '',
  category: 'Electronics',
  subcategory: '',
  catalogType: 'main',
  price: '',
  originalPrice: '',
  discount: '',
  badge: '',
  rating: '5.0',
  stockQuantity: '',
  inStock: true,
  description: '',
  image: '',
  department: 'Men',
  clothingType: 'Shirts',
  sizesText: 'S, M, L, XL'
};

/**
 * Admin Product Management CRUD Panel
 * Supports listing, search/filters/pagination, create + image upload, edit,
 * Multer image replacement, and safe product deletion.
 */
export default function AdminProductsTab() {
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);

  // Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [catalogTypeFilter, setCatalogTypeFilter] = useState('all');
  const [availabilityFilter, setAvailabilityFilter] = useState('all'); // 'all' | 'true' | 'false'

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  // Create Form State
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState(EMPTY_CREATE_FORM);
  const [createImageFile, setCreateImageFile] = useState(null);
  const [createImagePreview, setCreateImagePreview] = useState(null);
  const [submittingCreate, setSubmittingCreate] = useState(false);

  // Edit Form State
  const [editingProd, setEditingProd] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [submittingEdit, setSubmittingEdit] = useState(false);

  // Change Image State
  const [imageTarget, setImageTarget] = useState(null);
  const [replaceFile, setReplaceFile] = useState(null);
  const [replacePreview, setReplacePreview] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Delete Confirmation State
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const formatINR = (amt) => '₹' + Number(amt || 0).toLocaleString('en-IN');

  const loadProducts = useCallback(async (targetPage = page) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        catalogType: catalogTypeFilter,
        page: String(targetPage),
        limit: '10',
        format: 'envelope'
      });
      if (search.trim()) params.set('search', search.trim());
      if (categoryFilter !== 'all') params.set('category', categoryFilter);
      if (availabilityFilter !== 'all') params.set('inStock', availabilityFilter);

      const res = await api.get(`/api/products?${params.toString()}`);
      if (res && Array.isArray(res.data)) {
        setProducts(res.data);
        setPage(res.page || targetPage);
        setTotalPages(res.totalPages || 1);
        setTotalProducts(res.total || res.data.length);
      } else if (Array.isArray(res)) {
        setProducts(res);
        setTotalProducts(res.length);
        setTotalPages(1);
      }
    } catch (err) {
      setError(err.message || 'Failed to load products.');
    } finally {
      setLoading(false);
    }
  }, [page, search, categoryFilter, catalogTypeFilter, availabilityFilter]);

  useEffect(() => {
    loadProducts(page);
  }, [loadProducts, page]);

  // Clean up object URLs on unmount/reset
  useEffect(() => {
    return () => {
      if (createImagePreview) URL.revokeObjectURL(createImagePreview);
    };
  }, [createImagePreview]);

  useEffect(() => {
    return () => {
      if (replacePreview) URL.revokeObjectURL(replacePreview);
    };
  }, [replacePreview]);

  const validateImageFile = (file) => {
    if (!file) return null;
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      return 'Invalid image type. Please select a JPEG, PNG, WebP, or GIF image.';
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return 'Image file exceeds the 5MB maximum size limit.';
    }
    return null;
  };

  const handleCreateFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setCreateImageFile(null);
      setCreateImagePreview(null);
      return;
    }
    const errMsg = validateImageFile(file);
    if (errMsg) {
      setError(errMsg);
      e.target.value = '';
      return;
    }
    setError(null);
    setCreateImageFile(file);
    setCreateImagePreview(URL.createObjectURL(file));
  };

  const handleReplaceFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setReplaceFile(null);
      setReplacePreview(null);
      return;
    }
    const errMsg = validateImageFile(file);
    if (errMsg) {
      setError(errMsg);
      e.target.value = '';
      return;
    }
    setError(null);
    setReplaceFile(file);
    setReplacePreview(URL.createObjectURL(file));
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (submittingCreate) return;
    setError(null);
    setNotice(null);

    const priceNum = Number(createForm.price);
    if (!createForm.name.trim() || createForm.name.trim().length < 2) {
      setError('Product name must be at least 2 characters.');
      return;
    }
    if (createForm.price === '' || isNaN(priceNum) || priceNum < 0) {
      setError('Selling price must be a non-negative number.');
      return;
    }
    if (createForm.originalPrice !== '' && (isNaN(Number(createForm.originalPrice)) || Number(createForm.originalPrice) < 0)) {
      setError('Original price must be a non-negative number.');
      return;
    }
    const ratingNum = createForm.rating !== '' ? Number(createForm.rating) : 5.0;
    if (isNaN(ratingNum) || ratingNum < 0 || ratingNum > 5) {
      setError('Rating must be between 0 and 5.');
      return;
    }

    let parsedStock = null;
    if (createForm.stockQuantity !== '' && createForm.stockQuantity !== null) {
      const s = Number(createForm.stockQuantity);
      if (!Number.isInteger(s) || s < 0) {
        setError('Global Stock Quantity must be a non-negative whole number.');
        return;
      }
      parsedStock = s;
    }

    setSubmittingCreate(true);
    try {
      const payload = {
        name: createForm.name.trim(),
        category: createForm.catalogType === 'clothing' ? 'Fashion' : createForm.category.trim(),
        subcategory: createForm.subcategory.trim() || (createForm.catalogType === 'clothing' ? createForm.clothingType : 'General'),
        catalogType: createForm.catalogType,
        price: priceNum,
        originalPrice: createForm.originalPrice !== '' ? Number(createForm.originalPrice) : priceNum,
        discount: createForm.discount.trim() || null,
        badge: createForm.badge.trim() || null,
        rating: ratingNum,
        stockQuantity: parsedStock,
        inStock: parsedStock !== null ? parsedStock > 0 : Boolean(createForm.inStock),
        description: createForm.description.trim()
      };

      if (createForm.image.trim()) {
        payload.image = createForm.image.trim();
      }

      if (createForm.catalogType === 'clothing') {
        payload.department = createForm.department;
        payload.clothingType = createForm.clothingType.trim() || 'Apparel';
        payload.sizes = createForm.sizesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      }

      const createRes = await api.post('/api/products', payload);
      const createdProduct = createRes?.product;

      if (createdProduct && createImageFile) {
        const fd = new FormData();
        fd.append('image', createImageFile);
        await api.post(`/api/products/${createdProduct.id}/image`, fd);
      }

      setNotice(`Product "${createdProduct?.name || payload.name}" created successfully.`);
      setCreateForm(EMPTY_CREATE_FORM);
      setCreateImageFile(null);
      setCreateImagePreview(null);
      setShowCreate(false);
      await loadProducts(1);
    } catch (err) {
      setError(err.message || 'Failed to create product.');
    } finally {
      setSubmittingCreate(false);
    }
  };

  const openEditModal = (prod) => {
    setError(null);
    setNotice(null);
    setEditingProd(prod);
    setEditForm({
      name: prod.name || '',
      category: prod.category || '',
      subcategory: prod.subcategory || '',
      price: prod.price ?? '',
      originalPrice: prod.originalPrice ?? '',
      discount: prod.discount || '',
      badge: prod.badge || '',
      rating: prod.rating ?? '5.0',
      stockQuantity: typeof prod.stockQuantity === 'number' ? String(prod.stockQuantity) : '',
      inStock: prod.inStock !== false,
      description: prod.description || '',
      department: prod.department || 'Men',
      clothingType: prod.clothingType || prod.type || '',
      sizesText: Array.isArray(prod.sizes) ? prod.sizes.join(', ') : ''
    });
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingProd || !editForm || submittingEdit) return;
    setError(null);
    setNotice(null);

    const priceNum = Number(editForm.price);
    if (!editForm.name.trim() || editForm.name.trim().length < 2) {
      setError('Product name must be at least 2 characters.');
      return;
    }
    if (editForm.price === '' || isNaN(priceNum) || priceNum < 0) {
      setError('Price must be a non-negative number.');
      return;
    }
    if (editForm.originalPrice !== '' && (isNaN(Number(editForm.originalPrice)) || Number(editForm.originalPrice) < 0)) {
      setError('Original price must be a non-negative number.');
      return;
    }

    let parsedStock = null;
    if (editForm.stockQuantity !== '' && editForm.stockQuantity !== null) {
      const s = Number(editForm.stockQuantity);
      if (!Number.isInteger(s) || s < 0) {
        setError('Global Stock Quantity must be a non-negative whole number.');
        return;
      }
      parsedStock = s;
    }

    setSubmittingEdit(true);
    try {
      const payload = {
        name: editForm.name.trim(),
        category: editForm.category.trim(),
        subcategory: editForm.subcategory.trim(),
        price: priceNum,
        originalPrice: editForm.originalPrice === '' ? null : Number(editForm.originalPrice),
        discount: editForm.discount.trim() || null,
        badge: editForm.badge.trim() || null,
        rating: editForm.rating === '' ? undefined : Number(editForm.rating),
        stockQuantity: parsedStock,
        inStock: parsedStock !== null ? parsedStock > 0 : Boolean(editForm.inStock),
        description: editForm.description.trim()
      };

      if (editingProd.catalogType === 'clothing') {
        payload.department = editForm.department || null;
        payload.clothingType = editForm.clothingType.trim() || null;
        payload.sizes = editForm.sizesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      }

      const res = await api.put(`/api/products/${editingProd.id}`, payload);
      if (res && res.success) {
        setNotice(`Product "${res.product.name}" (${res.product.id}) updated successfully.`);
        setEditingProd(null);
        setEditForm(null);
        await loadProducts(page);
      }
    } catch (err) {
      setError(err.message || 'Failed to update product.');
    } finally {
      setSubmittingEdit(false);
    }
  };

  const handleImageReplaceSubmit = async (e) => {
    e.preventDefault();
    if (!imageTarget || !replaceFile || uploadingImage) return;
    setError(null);
    setNotice(null);
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append('image', replaceFile);
      const res = await api.post(`/api/products/${imageTarget.id}/image`, fd);
      if (res && res.success) {
        setNotice(`Image updated for "${imageTarget.name}".`);
        setImageTarget(null);
        setReplaceFile(null);
        setReplacePreview(null);
        await loadProducts(page);
      }
    } catch (err) {
      setError(err.message || 'Image upload failed. Existing product image was preserved.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setError(null);
    setNotice(null);
    setDeleting(true);
    try {
      const res = await api.delete(`/api/products/${deleteTarget.id}`);
      if (res && res.success) {
        setNotice(res.message);
        setDeleteTarget(null);
        await loadProducts(page);
      }
    } catch (err) {
      setError(err.message || 'Failed to delete product.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header & Controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.25rem', margin: 0 }}>
            Product Catalogue CRUD ({totalProducts})
          </h3>
          <p style={{ fontSize: '0.8rem', color: '#666', margin: '0.2rem 0 0' }}>
            Create, edit, upload Multer images, and delete catalogue products.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem' }}>
          <button
            type="button"
            onClick={() => loadProducts(page)}
            className="btn-auth"
            style={{ padding: '0.45rem 0.9rem', fontSize: '0.82rem' }}
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              setShowCreate((prev) => !prev);
              setEditingProd(null);
              setImageTarget(null);
              setError(null);
            }}
            className="btn-auth btn-auth-primary"
            style={{ padding: '0.45rem 1rem', fontSize: '0.82rem', fontWeight: 600 }}
          >
            {showCreate ? 'Close Form' : '+ Add Product'}
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
        gap: '0.75rem',
        padding: '0.9rem',
        backgroundColor: '#F9F9F8',
        border: '1px solid #E8E8E6',
        borderRadius: '6px',
        alignItems: 'center'
      }}>
        <input
          type="text"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search name or ID..."
          className="filter-select"
          style={{ padding: '0.45rem 0.65rem', fontSize: '0.82rem' }}
        />

        <select
          value={categoryFilter}
          onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
          className="filter-select"
          style={{ padding: '0.45rem 0.65rem', fontSize: '0.82rem' }}
        >
          <option value="all">All Categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>

        <select
          value={catalogTypeFilter}
          onChange={(e) => { setCatalogTypeFilter(e.target.value); setPage(1); }}
          className="filter-select"
          style={{ padding: '0.45rem 0.65rem', fontSize: '0.82rem' }}
        >
          <option value="all">All Catalogue Types</option>
          <option value="main">Main Catalogue</option>
          <option value="clothing">Clothing Catalogue</option>
        </select>

        <select
          value={availabilityFilter}
          onChange={(e) => { setAvailabilityFilter(e.target.value); setPage(1); }}
          className="filter-select"
          style={{ padding: '0.45rem 0.65rem', fontSize: '0.82rem' }}
        >
          <option value="all">All Availability</option>
          <option value="true">In Stock Only</option>
          <option value="false">Out of Stock Only</option>
        </select>
      </div>

      {/* Feedback Banners */}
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

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <div style={{
          padding: '1.15rem',
          backgroundColor: '#FEF2F2',
          border: '1.5px solid #DC2626',
          borderRadius: '6px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <div style={{ fontSize: '0.85rem', color: '#7F1D1D', maxWidth: '620px' }}>
            <strong>Confirm Delete:</strong> Permanently delete <strong>{deleteTarget.name}</strong> (<code>{deleteTarget.id}</code>)?
            <div style={{ fontSize: '0.78rem', marginTop: '0.25rem' }}>
              Products referenced by existing orders cannot be deleted to preserve order history (set stock to 0 instead).
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              disabled={deleting}
              onClick={handleConfirmDelete}
              className="btn-auth"
              style={{ padding: '0.45rem 1rem', fontSize: '0.82rem', backgroundColor: '#DC2626', color: '#FFFFFF', borderColor: '#DC2626' }}
            >
              {deleting ? 'Processing...' : 'Confirm Delete'}
            </button>
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="btn-auth"
              style={{ padding: '0.45rem 1rem', fontSize: '0.82rem' }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Create Product Form */}
      {showCreate && (
        <form onSubmit={handleCreateSubmit} style={{
          border: '1px solid #0F0F0F',
          borderRadius: '6px',
          padding: '1.25rem',
          backgroundColor: '#F9F9F8'
        }}>
          <h4 style={{ margin: '0 0 1rem', fontSize: '1.05rem' }}>Add New Product</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
            <div>
              <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Product Name *</label>
              <input
                type="text"
                required
                value={createForm.name}
                onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                className="filter-select"
                style={{ width: '100%', padding: '0.45rem' }}
                placeholder="e.g. Studio Wireless Speaker"
              />
            </div>

            <div>
              <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Catalogue Type *</label>
              <select
                value={createForm.catalogType}
                onChange={(e) => setCreateForm({
                  ...createForm,
                  catalogType: e.target.value,
                  category: e.target.value === 'clothing' ? 'Fashion' : 'Electronics'
                })}
                className="filter-select"
                style={{ width: '100%', padding: '0.45rem' }}
              >
                <option value="main">Main Catalogue</option>
                <option value="clothing">Clothing Catalogue</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Category *</label>
              {createForm.catalogType === 'clothing' ? (
                <input
                  type="text"
                  value="Fashion"
                  disabled
                  className="filter-select"
                  style={{ width: '100%', padding: '0.45rem', backgroundColor: '#EAEAE8' }}
                />
              ) : (
                <select
                  value={createForm.category}
                  onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })}
                  className="filter-select"
                  style={{ width: '100%', padding: '0.45rem' }}
                >
                  {CATEGORIES.filter(c => c !== 'Fashion').map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              )}
            </div>

            <div>
              <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Subcategory</label>
              <input
                type="text"
                value={createForm.subcategory}
                onChange={(e) => setCreateForm({ ...createForm, subcategory: e.target.value })}
                className="filter-select"
                style={{ width: '100%', padding: '0.45rem' }}
                placeholder="e.g. Audio, Skincare"
              />
            </div>

            <div>
              <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Selling Price (₹) *</label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={createForm.price}
                onChange={(e) => setCreateForm({ ...createForm, price: e.target.value })}
                className="filter-select"
                style={{ width: '100%', padding: '0.45rem' }}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Original Price (₹)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={createForm.originalPrice}
                onChange={(e) => setCreateForm({ ...createForm, originalPrice: e.target.value })}
                className="filter-select"
                style={{ width: '100%', padding: '0.45rem' }}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Discount Label</label>
              <input
                type="text"
                value={createForm.discount}
                onChange={(e) => setCreateForm({ ...createForm, discount: e.target.value })}
                className="filter-select"
                style={{ width: '100%', padding: '0.45rem' }}
                placeholder="e.g. 20% OFF"
              />
            </div>

            <div>
              <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Badge</label>
              <input
                type="text"
                value={createForm.badge}
                onChange={(e) => setCreateForm({ ...createForm, badge: e.target.value })}
                className="filter-select"
                style={{ width: '100%', padding: '0.45rem' }}
                placeholder="e.g. NEW, BESTSELLER"
              />
            </div>

            <div>
              <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Rating (0–5)</label>
              <input
                type="number"
                min="0"
                max="5"
                step="0.1"
                value={createForm.rating}
                onChange={(e) => setCreateForm({ ...createForm, rating: e.target.value })}
                className="filter-select"
                style={{ width: '100%', padding: '0.45rem' }}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Global Stock Qty</label>
              <input
                type="number"
                min="0"
                step="1"
                value={createForm.stockQuantity}
                onChange={(e) => setCreateForm({ ...createForm, stockQuantity: e.target.value })}
                className="filter-select"
                style={{ width: '100%', padding: '0.45rem' }}
                placeholder="Optional (leave blank for general In Stock)"
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', paddingTop: '1.2rem' }}>
              <input
                id="create-in-stock"
                type="checkbox"
                disabled={createForm.stockQuantity !== ''}
                checked={createForm.stockQuantity !== '' ? Number(createForm.stockQuantity) > 0 : createForm.inStock}
                onChange={(e) => setCreateForm({ ...createForm, inStock: e.target.checked })}
              />
              <label htmlFor="create-in-stock" style={{ fontSize: '0.82rem', fontWeight: 600 }}>In Stock</label>
            </div>
          </div>

          {createForm.catalogType === 'clothing' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.85rem', marginTop: '0.85rem', paddingTop: '0.85rem', borderTop: '1px solid #E8E8E6' }}>
              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Department</label>
                <select
                  value={createForm.department}
                  onChange={(e) => setCreateForm({ ...createForm, department: e.target.value })}
                  className="filter-select"
                  style={{ width: '100%', padding: '0.45rem' }}
                >
                  <option value="Men">Men</option>
                  <option value="Women">Women</option>
                  <option value="Unisex">Unisex</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Clothing Type</label>
                <input
                  type="text"
                  value={createForm.clothingType}
                  onChange={(e) => setCreateForm({ ...createForm, clothingType: e.target.value })}
                  className="filter-select"
                  style={{ width: '100%', padding: '0.45rem' }}
                  placeholder="Shirts, T-shirts, Dresses..."
                />
              </div>
              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Sizes (comma-separated)</label>
                <input
                  type="text"
                  value={createForm.sizesText}
                  onChange={(e) => setCreateForm({ ...createForm, sizesText: e.target.value })}
                  className="filter-select"
                  style={{ width: '100%', padding: '0.45rem' }}
                  placeholder="S, M, L, XL"
                />
              </div>
            </div>
          )}

          <div style={{ marginTop: '0.85rem' }}>
            <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Description</label>
            <textarea
              rows="2"
              value={createForm.description}
              onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
              className="filter-select"
              style={{ width: '100%', padding: '0.45rem' }}
              placeholder="Product specifications and overview..."
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.85rem', marginTop: '0.85rem', alignItems: 'center' }}>
            <div>
              <label style={{ fontSize: '0.76rem', fontWeight: 600, display: 'block', marginBottom: '0.25rem' }}>
                Upload Image (JPEG/PNG/WebP/GIF, max 5MB)
              </label>
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleCreateFileChange} />
            </div>
            <div>
              <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Or External Image URL (optional fallback)</label>
              <input
                type="url"
                value={createForm.image}
                onChange={(e) => setCreateForm({ ...createForm, image: e.target.value })}
                className="filter-select"
                style={{ width: '100%', padding: '0.45rem' }}
                placeholder="https://..."
              />
            </div>
            {(createImagePreview || createForm.image) && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <img
                  src={createImagePreview || createForm.image}
                  alt="Preview"
                  style={{ width: '56px', height: '56px', objectFit: 'contain', backgroundColor: '#FFF', border: '1px solid #DDD', borderRadius: '4px' }}
                />
                <span style={{ fontSize: '0.75rem', color: '#555' }}>Image Preview</span>
              </div>
            )}
          </div>

          <div style={{ marginTop: '1rem', display: 'flex', gap: '0.6rem' }}>
            <button
              type="submit"
              disabled={submittingCreate}
              className="btn-auth btn-auth-primary"
              style={{ padding: '0.5rem 1.25rem', fontSize: '0.85rem', fontWeight: 600 }}
            >
              {submittingCreate ? 'Creating Product...' : 'Create Product'}
            </button>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="btn-auth"
              style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Edit Product Form */}
      {editingProd && editForm && (
        <form onSubmit={handleEditSubmit} style={{
          border: '1px solid #0F0F0F',
          borderRadius: '6px',
          padding: '1.25rem',
          backgroundColor: '#F9F9F8'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
            <h4 style={{ margin: 0, fontSize: '1.05rem' }}>
              Edit Product: {editingProd.name} (<code>{editingProd.id}</code> · {editingProd.catalogType || 'main'})
            </h4>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
            <div>
              <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Product Name *</label>
              <input
                type="text"
                required
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                className="filter-select"
                style={{ width: '100%', padding: '0.45rem' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Category *</label>
              <input
                type="text"
                required
                value={editForm.category}
                onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                className="filter-select"
                style={{ width: '100%', padding: '0.45rem' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Subcategory</label>
              <input
                type="text"
                value={editForm.subcategory}
                onChange={(e) => setEditForm({ ...editForm, subcategory: e.target.value })}
                className="filter-select"
                style={{ width: '100%', padding: '0.45rem' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Selling Price (₹) *</label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={editForm.price}
                onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                className="filter-select"
                style={{ width: '100%', padding: '0.45rem' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Original Price (₹)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={editForm.originalPrice}
                onChange={(e) => setEditForm({ ...editForm, originalPrice: e.target.value })}
                className="filter-select"
                style={{ width: '100%', padding: '0.45rem' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Discount Label</label>
              <input
                type="text"
                value={editForm.discount}
                onChange={(e) => setEditForm({ ...editForm, discount: e.target.value })}
                className="filter-select"
                style={{ width: '100%', padding: '0.45rem' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Badge</label>
              <input
                type="text"
                value={editForm.badge}
                onChange={(e) => setEditForm({ ...editForm, badge: e.target.value })}
                className="filter-select"
                style={{ width: '100%', padding: '0.45rem' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Rating (0–5)</label>
              <input
                type="number"
                min="0"
                max="5"
                step="0.1"
                value={editForm.rating}
                onChange={(e) => setEditForm({ ...editForm, rating: e.target.value })}
                className="filter-select"
                style={{ width: '100%', padding: '0.45rem' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Global Stock Qty</label>
              <input
                type="number"
                min="0"
                step="1"
                value={editForm.stockQuantity}
                onChange={(e) => setEditForm({ ...editForm, stockQuantity: e.target.value })}
                className="filter-select"
                style={{ width: '100%', padding: '0.45rem' }}
                placeholder="Optional (leave blank for general)"
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', paddingTop: '1.2rem' }}>
              <input
                id="edit-in-stock"
                type="checkbox"
                disabled={editForm.stockQuantity !== ''}
                checked={editForm.stockQuantity !== '' ? Number(editForm.stockQuantity) > 0 : editForm.inStock}
                onChange={(e) => setEditForm({ ...editForm, inStock: e.target.checked })}
              />
              <label htmlFor="edit-in-stock" style={{ fontSize: '0.82rem', fontWeight: 600 }}>Available (inStock)</label>
            </div>
          </div>

          {editingProd.catalogType === 'clothing' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.85rem', marginTop: '0.85rem', paddingTop: '0.85rem', borderTop: '1px solid #E8E8E6' }}>
              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Department</label>
                <select
                  value={editForm.department}
                  onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                  className="filter-select"
                  style={{ width: '100%', padding: '0.45rem' }}
                >
                  <option value="Men">Men</option>
                  <option value="Women">Women</option>
                  <option value="Unisex">Unisex</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Clothing Type</label>
                <input
                  type="text"
                  value={editForm.clothingType}
                  onChange={(e) => setEditForm({ ...editForm, clothingType: e.target.value })}
                  className="filter-select"
                  style={{ width: '100%', padding: '0.45rem' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Sizes (comma-separated)</label>
                <input
                  type="text"
                  value={editForm.sizesText}
                  onChange={(e) => setEditForm({ ...editForm, sizesText: e.target.value })}
                  className="filter-select"
                  style={{ width: '100%', padding: '0.45rem' }}
                />
              </div>
            </div>
          )}

          <div style={{ marginTop: '0.85rem' }}>
            <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Description</label>
            <textarea
              rows="2"
              value={editForm.description}
              onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
              className="filter-select"
              style={{ width: '100%', padding: '0.45rem' }}
            />
          </div>

          <div style={{ marginTop: '1rem', display: 'flex', gap: '0.6rem' }}>
            <button
              type="submit"
              disabled={submittingEdit}
              className="btn-auth btn-auth-primary"
              style={{ padding: '0.5rem 1.25rem', fontSize: '0.85rem', fontWeight: 600 }}
            >
              {submittingEdit ? 'Saving Changes...' : 'Save Changes'}
            </button>
            <button
              type="button"
              onClick={() => { setEditingProd(null); setEditForm(null); }}
              className="btn-auth"
              style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Replace Image Panel */}
      {imageTarget && (
        <form onSubmit={handleImageReplaceSubmit} style={{
          border: '1px solid #0F0F0F',
          borderRadius: '6px',
          padding: '1.25rem',
          backgroundColor: '#F9F9F8'
        }}>
          <h4 style={{ margin: '0 0 0.75rem', fontSize: '1rem' }}>
            Change Product Image: {imageTarget.name} (<code>{imageTarget.id}</code>)
          </h4>
          <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.72rem', color: '#666', marginBottom: '0.25rem' }}>Current</div>
              <img
                src={imageTarget.image}
                alt={imageTarget.name}
                style={{ width: '64px', height: '64px', objectFit: 'contain', backgroundColor: '#FFF', border: '1px solid #DDD', borderRadius: '4px' }}
              />
            </div>

            {replacePreview && (
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '0.72rem', color: '#166534', fontWeight: 700, marginBottom: '0.25rem' }}>New Preview</div>
                <img
                  src={replacePreview}
                  alt="New preview"
                  style={{ width: '64px', height: '64px', objectFit: 'contain', backgroundColor: '#FFF', border: '1.5px solid #166534', borderRadius: '4px' }}
                />
              </div>
            )}

            <div style={{ flex: 1, minWidth: '220px' }}>
              <input
                type="file"
                required
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleReplaceFileChange}
              />
              <div style={{ fontSize: '0.74rem', color: '#666', marginTop: '0.3rem' }}>
                Uploads via Multer (<code>POST /api/products/:id/image</code>). Allowed: JPEG, PNG, WebP, GIF (max 5MB).
              </div>
            </div>
          </div>

          <div style={{ marginTop: '1rem', display: 'flex', gap: '0.6rem' }}>
            <button
              type="submit"
              disabled={!replaceFile || uploadingImage}
              className="btn-auth btn-auth-primary"
              style={{ padding: '0.45rem 1.1rem', fontSize: '0.82rem', fontWeight: 600 }}
            >
              {uploadingImage ? 'Uploading...' : 'Upload & Replace Image'}
            </button>
            <button
              type="button"
              onClick={() => { setImageTarget(null); setReplaceFile(null); setReplacePreview(null); }}
              className="btn-auth"
              style={{ padding: '0.45rem 1rem', fontSize: '0.82rem' }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Product Table */}
      {loading ? (
        <p style={{ color: '#666', padding: '1rem 0' }}>Loading catalogue products...</p>
      ) : products.length === 0 ? (
        <div style={{ padding: '2rem', textAlign: 'center', backgroundColor: '#F9F9F8', borderRadius: '6px', border: '1px dashed #DDD' }}>
          <p style={{ margin: 0, color: '#666' }}>No products match your current search or filter criteria.</p>
        </div>
      ) : (
        <div style={{ overflowX: 'auto', border: '1px solid #E8E8E6', borderRadius: '6px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
            <thead>
              <tr style={{ backgroundColor: '#F9F9F8', borderBottom: '1px solid #E8E8E6', textAlign: 'left' }}>
                <th style={{ padding: '0.6rem 0.75rem' }}>Product</th>
                <th style={{ padding: '0.6rem 0.75rem' }}>Category</th>
                <th style={{ padding: '0.6rem 0.75rem' }}>Type</th>
                <th style={{ padding: '0.6rem 0.75rem' }}>Price</th>
                <th style={{ padding: '0.6rem 0.75rem' }}>Rating</th>
                <th style={{ padding: '0.6rem 0.75rem' }}>Status</th>
                <th style={{ padding: '0.6rem 0.75rem' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((prod) => (
                <tr key={prod.id} style={{ borderBottom: '1px solid #F0F0EE' }}>
                  <td style={{ padding: '0.6rem 0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                      <img
                        src={prod.image}
                        alt={prod.name}
                        style={{ width: '40px', height: '40px', objectFit: 'contain', backgroundColor: '#F9F9F8', border: '1px solid #E8E8E6', borderRadius: '4px', flexShrink: 0 }}
                      />
                      <div>
                        <div style={{ fontWeight: 600, color: '#0F0F0F' }}>{prod.name}</div>
                        <div style={{ fontSize: '0.72rem', color: '#777', fontFamily: 'monospace' }}>{prod.id}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '0.6rem 0.75rem' }}>{prod.category}</td>
                  <td style={{ padding: '0.6rem 0.75rem', textTransform: 'capitalize' }}>{prod.catalogType || 'main'}</td>
                  <td style={{ padding: '0.6rem 0.75rem' }}>
                    <strong>{formatINR(prod.price)}</strong>
                    {prod.originalPrice && prod.originalPrice > prod.price && (
                      <div style={{ fontSize: '0.72rem', color: '#888', textDecoration: 'line-through' }}>
                        {formatINR(prod.originalPrice)}
                      </div>
                    )}
                    {prod.discount && (
                      <span style={{ fontSize: '0.7rem', color: '#166534', fontWeight: 600 }}>{prod.discount}</span>
                    )}
                  </td>
                  <td style={{ padding: '0.6rem 0.75rem' }}>★ {prod.rating ?? '—'}</td>
                  <td style={{ padding: '0.6rem 0.75rem' }}>
                    {prod.inStock ? (
                      <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '0.15rem 0.5rem', borderRadius: '10px', backgroundColor: '#DCFCE7', color: '#166534' }}>
                        In Stock{typeof prod.stockQuantity === 'number' ? ` (${prod.stockQuantity})` : ''}
                      </span>
                    ) : (
                      <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '0.15rem 0.5rem', borderRadius: '10px', backgroundColor: '#FEE2E2', color: '#991B1B' }}>
                        Out of Stock{typeof prod.stockQuantity === 'number' ? ' (0)' : ''}
                      </span>
                    )}
                  </td>
                  <td style={{ padding: '0.6rem 0.75rem' }}>
                    <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => openEditModal(prod)}
                        className="btn-auth"
                        style={{ padding: '0.24rem 0.55rem', fontSize: '0.74rem' }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => { setImageTarget(prod); setReplaceFile(null); setReplacePreview(null); setShowCreate(false); setEditingProd(null); }}
                        className="btn-auth"
                        style={{ padding: '0.24rem 0.55rem', fontSize: '0.74rem' }}
                      >
                        Image
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(prod)}
                        className="btn-auth"
                        style={{ padding: '0.24rem 0.55rem', fontSize: '0.74rem', color: '#991B1B', borderColor: '#FCA5A5' }}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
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
