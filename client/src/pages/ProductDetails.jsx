import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import api from '../services/api.js';
import { useCart } from '../hooks/useCart.js';
import { useWishlist } from '../hooks/useWishlist.js';
import { useAuth } from '../hooks/useAuth.js';

/**
 * TechMart — Dedicated Product Details Page Component
 * Refined to meet Strict Requirements:
 * - Fits within the visible viewport (height: calc(100vh - 70px))
 * - No page scrollbar (no vertical or horizontal scroll)
 * - No footer rendered (handled in MainLayout)
 * - Clean, fixed-height composition with immediate access to Add to Bag and Wishlist
 */
export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { isAuthenticated } = useAuth();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [imgError, setImgError] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState(null);
  const [addedAnimation, setAddedAnimation] = useState(false);
  const [wishlistFeedback, setWishlistFeedback] = useState(null);

  const formatINR = (amt) => '₹' + Number(amt || 0).toLocaleString('en-IN');

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError(null);
    setImgError(false);
    setQuantity(1);

    async function loadProduct() {
      try {
        const response = await api.get(`/api/products/${id}`);
        if (!isMounted) return;

        if (response && response.product) {
          const prod = response.product;
          setProduct(prod);
          if (Array.isArray(prod.sizes) && prod.sizes.length > 0) {
            setSelectedSize(prod.sizes[0]);
          } else {
            setSelectedSize(null);
          }
        } else {
          setError(`Product with ID '${id}' not found.`);
        }
      } catch (err) {
        if (!isMounted) return;
        setError(err.message || 'Unable to load product details.');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadProduct();

    return () => {
      isMounted = false;
    };
  }, [id]);

  const handleAddToCart = () => {
    if (!product || !product.inStock) return;
    addToCart(product, quantity, selectedSize);

    setAddedAnimation(true);
    setTimeout(() => {
      setAddedAnimation(false);
    }, 1500);
  };

  const handleWishlistToggle = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }

    const res = await toggleWishlist(product);
    if (res?.requiresAuth) {
      navigate('/login', { state: { from: location } });
      return;
    }

    setWishlistFeedback(res?.inWishlist ? 'Saved to Wishlist ♥' : 'Removed from Wishlist');
    setTimeout(() => {
      setWishlistFeedback(null);
    }, 2000);
  };

  const getBackLink = () => {
    if (!product) return { to: '/', label: 'Back to Catalogue' };
    if (product.catalogType === 'clothing' || product.clothingType || product.department) {
      return { to: '/clothing', label: 'Back to Clothing' };
    }
    const cat = (product.category || '').toLowerCase();
    if (cat.includes('elect')) return { to: '/electronics', label: 'Back to Electronics' };
    if (cat.includes('home')) return { to: '/home-kitchen', label: 'Back to Home & Kitchen' };
    if (cat.includes('beauty')) return { to: '/personal-beauty', label: 'Back to Personal Care' };
    return { to: '/', label: 'Back to Storefront' };
  };

  if (loading) {
    return (
      <div className="product-details-viewport">
        <div className="product-details-inner" style={{ textAlign: 'center', justifyContent: 'center' }}>
          <div className="spinner" style={{ margin: '0 auto 1rem' }} />
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Loading product details...</p>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="product-details-viewport">
        <div className="product-details-inner" style={{ textAlign: 'center', justifyContent: 'center', maxWidth: '560px' }}>
          <div className="alert-box error" style={{ padding: '2rem 1.5rem' }}>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '0.75rem', fontFamily: 'var(--font-serif)' }}>
              Product Not Found
            </h2>
            <p style={{ fontSize: '0.9rem', marginBottom: '1.25rem' }}>
              {error || `We couldn't locate product "${id}". It may be temporarily unavailable.`}
            </p>
            <Link to="/" className="btn-hero-primary" style={{ display: 'inline-block' }}>
              Return to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const backLink = getBackLink();
  const savedInWishlist = isInWishlist(product.id);

  return (
    <div className="product-details-viewport">
      <div className="product-details-inner">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="product-details-breadcrumb">
          <Link to="/">Home</Link>
          <span className="breadcrumb-separator">/</span>
          <Link to={backLink.to}>{backLink.label.replace('Back to ', '')}</Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current-product">{product.name}</span>
        </nav>

        {/* 2-Column Split: Image on Left, Details & Actions on Right */}
        <div className="product-details-grid-viewport">
          {/* Left Column: Product Image Box */}
          <div className="product-details-media-container">
            <div className="product-details-image-card">
              {/* Badges */}
              <div className="product-details-badges">
                {product.badge && (
                  <span className="product-badge-pill" style={{ position: 'static' }}>
                    {product.badge}
                  </span>
                )}
                {!product.inStock && (
                  <span className="product-out-of-stock-pill" style={{ position: 'static' }}>
                    Out of Stock
                  </span>
                )}
              </div>

              {!imgError && product.image ? (
                <img
                  src={product.image}
                  alt={product.name}
                  className="product-details-img"
                  onError={() => setImgError(true)}
                />
              ) : (
                <div className="product-details-fallback">
                  <span style={{ fontSize: '2.5rem' }}>📦</span>
                  <span style={{ fontWeight: 600 }}>{product.name}</span>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Metadata, Description, Pricing, and Actions */}
          <div className="product-details-info-panel">
            {/* Category / Subcategory & Department Tags */}
            <div className="product-details-tags">
              <span className="product-category-pill">
                {product.subcategory || product.category}
              </span>
              {product.department && (
                <span className="product-dept-pill">{product.department}</span>
              )}
              {product.clothingType && (
                <span className="product-type-pill">{product.clothingType}</span>
              )}
            </div>

            {/* Product Title */}
            <h1 className="product-details-title">{product.name}</h1>

            {/* Rating and Availability */}
            <div className="product-details-rating-row">
              <span className="product-star">★</span>
              <span className="product-rating-num">
                {Number(product.rating || 5).toFixed(1)}
              </span>
              <span className="product-reviews-count">
                ({product.reviewsCount || 0} reviews)
              </span>
              <span className="product-divider-dot">•</span>
              <span className={`product-stock-status ${product.inStock ? 'in-stock' : 'out-of-stock'}`}>
                {product.inStock ? '● In Stock' : '✕ Out of Stock'}
              </span>
            </div>

            {/* Pricing */}
            <div className="product-details-pricing-row">
              <span className="product-details-price">{formatINR(product.price)}</span>
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="product-details-original-price">
                  {formatINR(product.originalPrice)}
                </span>
              )}
              {product.discount && (
                <span className="discount-tag">{product.discount}</span>
              )}
            </div>

            {/* Description */}
            {product.description && (
              <p className="product-details-desc">{product.description}</p>
            )}

            {/* Size Variant Selector for Apparel */}
            {Array.isArray(product.sizes) && product.sizes.length > 0 && (
              <div className="product-details-sizes-block">
                <span className="product-sizes-label">
                  Size: <strong>{selectedSize}</strong>
                </span>
                <div className="product-sizes-list">
                  {product.sizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      className={`size-pill ${selectedSize === s ? 'active' : ''}`}
                      onClick={() => setSelectedSize(s)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity Stepper & Actions */}
            <div className="product-details-actions-wrapper">
              {product.inStock && (
                <div className="product-qty-stepper">
                  <span className="product-qty-label">Qty:</span>
                  <div className="stepper-controls">
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                      aria-label="Decrease quantity"
                    >
                      −
                    </button>
                    <span className="stepper-value">{quantity}</span>
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() => setQuantity((q) => q + 1)}
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>
                </div>
              )}

              <div className="product-action-buttons">
                <button
                  type="button"
                  className="add-to-cart-btn product-action-primary-btn"
                  onClick={handleAddToCart}
                  disabled={!product.inStock}
                  style={{ backgroundColor: addedAnimation ? '#166534' : undefined }}
                >
                  {addedAnimation ? (
                    <>
                      <span>✓</span>
                      <span>Added to Bag</span>
                    </>
                  ) : !product.inStock ? (
                    'Unavailable'
                  ) : (
                    <>
                      <span>+</span>
                      <span>Add to Bag</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleWishlistToggle}
                  className={`product-wishlist-action-btn ${savedInWishlist ? 'saved' : ''}`}
                  title={savedInWishlist ? 'Remove from Wishlist' : 'Save to Wishlist'}
                >
                  <span style={{ fontSize: '1.25rem', lineHeight: 1 }}>
                    {savedInWishlist ? '♥' : '♡'}
                  </span>
                  <span>{savedInWishlist ? 'Saved' : 'Wishlist'}</span>
                </button>
              </div>
            </div>

            {/* Back to Catalogue */}
            <div className="product-details-back-link">
              <Link to={backLink.to}>← {backLink.label}</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
