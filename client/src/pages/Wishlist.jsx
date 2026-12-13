import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useWishlist } from '../hooks/useWishlist.js';
import { useCart } from '../hooks/useCart.js';
import { useAuth } from '../hooks/useAuth.js';

/**
 * TechMart — Wishlist Page Component
 * 
 * Standalone viewport-fit layout:
 * - Dedicated top bar with TECHMART brand logo and back-to-store navigation
 * - Strictly fits browser viewport with zero page-level scrolling
 * - Contained internal scrolling for populated product collections
 * - Authenticated user-scoped saved products listing
 * - Instant item removal with optimistic sync
 * - Seamless "Move to Bag" integration with CartContext
 * - Centered empty, guest, and error states
 */
export default function Wishlist() {
  const location = useLocation();
  const { wishlist, loading, error, removeFromWishlist, refreshWishlist } = useWishlist();
  const { addToCart, openCart } = useCart();
  const { isAuthenticated } = useAuth();

  const [movingId, setMovingId] = useState(null);

  const formatINR = (amt) => '₹' + Number(amt || 0).toLocaleString('en-IN');

  const handleMoveToCart = (product) => {
    if (!product || !product.inStock) return;
    setMovingId(product.id);

    // Default to first size variant if apparel
    const size = Array.isArray(product.sizes) && product.sizes.length > 0 ? product.sizes[0] : null;
    addToCart(product, 1, size);
    openCart();

    setTimeout(() => {
      setMovingId(null);
    }, 1200);
  };

  const handleRemove = async (productId) => {
    await removeFromWishlist(productId);
  };

  // Top navigation header bar component
  const WishlistTopBar = ({ count }) => (
    <header className="wishlist-top-bar">
      <Link to="/" className="auth-logo" style={{ textDecoration: 'none', color: '#0F0F0F' }}>
        TECHMART
      </Link>
      <div className="wishlist-top-meta">
        {typeof count === 'number' && (
          <span className="wishlist-counter-badge">
            {count} {count === 1 ? 'saved item' : 'saved items'}
          </span>
        )}
        <Link to="/" className="wishlist-back-link">
          ← Continue Shopping
        </Link>
      </div>
    </header>
  );

  // Guest State: User is not authenticated
  if (!isAuthenticated) {
    return (
      <div className="wishlist-viewport">
        <WishlistTopBar />
        <div className="wishlist-centered-container">
          <div className="wishlist-dialog-card">
            <span style={{ fontSize: '2.75rem', display: 'block', marginBottom: '0.75rem', color: '#EF4444' }}>♡</span>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#0F0F0F', marginBottom: '0.5rem' }}>
              Your Wishlist Awaits
            </h2>
            <p style={{ color: '#666', fontSize: '0.9rem', lineHeight: 1.5, marginBottom: '1.75rem' }}>
              Sign in to save curated hardware and apparel, track price changes, and easily move items to your shopping bag across all devices.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
              <Link
                to="/login"
                state={{ from: location }}
                className="btn-auth btn-auth-primary"
                style={{ padding: '0.65rem 1.75rem', textDecoration: 'none' }}
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="btn-auth"
                style={{ padding: '0.65rem 1.5rem', textDecoration: 'none' }}
              >
                Create Account
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Loading State
  if (loading && wishlist.length === 0) {
    return (
      <div className="wishlist-viewport">
        <WishlistTopBar />
        <div className="wishlist-scrollable-content">
          <div className="wishlist-content-inner">
            <div style={{ height: '28px', width: '180px', backgroundColor: '#E8E8E6', borderRadius: '4px', marginBottom: '2rem' }} />
            <div className="wishlist-grid">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} style={{ height: '340px', backgroundColor: '#F0F0EE', borderRadius: '6px' }} />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Error State
  if (error && wishlist.length === 0) {
    return (
      <div className="wishlist-viewport">
        <WishlistTopBar />
        <div className="wishlist-centered-container">
          <div className="wishlist-dialog-card" style={{ border: '1px solid #FECACA', backgroundColor: '#FEF2F2' }}>
            <h3 style={{ marginBottom: '0.5rem', fontWeight: 600, color: '#991B1B' }}>Error Loading Wishlist</h3>
            <p style={{ marginBottom: '1.25rem', fontSize: '0.9rem', color: '#991B1B' }}>{error}</p>
            <button
              type="button"
              onClick={refreshWishlist}
              className="btn-auth"
              style={{ padding: '0.5rem 1.25rem', cursor: 'pointer' }}
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Empty State
  if (wishlist.length === 0) {
    return (
      <div className="wishlist-viewport">
        <WishlistTopBar count={0} />
        <div className="wishlist-centered-container">
          <div className="wishlist-dialog-card">
            <span style={{ fontSize: '3rem', display: 'block', marginBottom: '0.75rem', color: '#D0D0CE' }}>♡</span>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#0F0F0F', marginBottom: '0.5rem' }}>
              Your Wishlist is Empty
            </h2>
            <p style={{ color: '#666', fontSize: '0.9rem', lineHeight: 1.5, marginBottom: '1.75rem' }}>
              Explore our minimalist hardware and apparel catalogues. Click the heart icon on any product to save it here for later.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link
                to="/electronics"
                className="btn-auth btn-auth-primary"
                style={{ textDecoration: 'none', padding: '0.65rem 1.5rem' }}
              >
                Explore Electronics
              </Link>
              <Link
                to="/clothing"
                className="btn-auth"
                style={{ textDecoration: 'none', padding: '0.65rem 1.5rem' }}
              >
                Explore Apparel
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Populated Wishlist View
  return (
    <div className="wishlist-viewport">
      <WishlistTopBar count={wishlist.length} />

      <div className="wishlist-scrollable-content">
        <div className="wishlist-content-inner">
          {/* Header Row */}
          <div className="wishlist-header-row">
            <div>
              <h1 style={{ fontSize: '1.6rem', fontWeight: 700, margin: 0, color: '#0F0F0F' }}>
                My Wishlist
              </h1>
              <p style={{ color: '#666', fontSize: '0.85rem', margin: '0.25rem 0 0 0' }}>
                Saved hardware and apparel in your personal collection
              </p>
            </div>
          </div>

          {/* Grid of Wishlist Items */}
          <div className="wishlist-grid">
            {wishlist.map((item) => {
              const isMoving = movingId === item.id;

              return (
                <article
                  key={item.id}
                  className="product-card"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    boxShadow: '0 2px 10px rgba(0, 0, 0, 0.03)'
                  }}
                >
                  <div>
                    {/* Media Box */}
                    <div className="product-media-box" style={{ position: 'relative' }}>
                      {!item.inStock && (
                        <span className="product-out-of-stock-pill">Out of Stock</span>
                      )}

                      {/* Remove Button */}
                      <button
                        type="button"
                        onClick={() => handleRemove(item.id)}
                        style={{
                          position: 'absolute',
                          top: '0.65rem',
                          right: '0.65rem',
                          zIndex: 3,
                          width: '30px',
                          height: '30px',
                          borderRadius: '50%',
                          backgroundColor: 'rgba(255, 255, 255, 0.95)',
                          border: '1px solid #E8E8E6',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          fontSize: '0.9rem',
                          color: '#666',
                          transition: 'all 0.15s ease'
                        }}
                        title="Remove from wishlist"
                        aria-label={`Remove ${item.name} from wishlist`}
                      >
                        ✕
                      </button>

                      <Link to={`/products/${item.id}`} style={{ display: 'block', width: '100%', height: '100%' }}>
                        {item.image ? (
                          <img src={item.image} alt={item.name} loading="lazy" />
                        ) : (
                          <div style={{
                            width: '100%',
                            height: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: '#F0F0EE',
                            color: '#888'
                          }}>
                            📦
                          </div>
                        )}
                      </Link>
                    </div>

                    {/* Details */}
                    <div style={{ padding: '0.9rem 0 0.4rem' }}>
                      <div className="product-category-tag">
                        {item.subcategory || item.department || item.category}
                      </div>
                      <Link
                        to={`/products/${item.id}`}
                        style={{ textDecoration: 'none', color: 'inherit' }}
                      >
                        <h3 className="product-title" title={item.name} style={{ margin: '0.35rem 0 0.5rem' }}>
                          {item.name}
                        </h3>
                      </Link>

                      <div className="product-pricing">
                        <span className="current-price">{formatINR(item.price)}</span>
                        {item.originalPrice && item.originalPrice > item.price && (
                          <span className="original-price">{formatINR(item.originalPrice)}</span>
                        )}
                        {item.discount && (
                          <span className="discount-tag">{item.discount}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.9rem' }}>
                    <button
                      type="button"
                      className="add-to-cart-btn"
                      onClick={() => handleMoveToCart(item)}
                      disabled={!item.inStock}
                      style={{
                        flex: 1,
                        backgroundColor: isMoving ? '#166534' : undefined,
                        cursor: item.inStock ? 'pointer' : 'not-allowed'
                      }}
                    >
                      {isMoving ? '✓ In Bag' : !item.inStock ? 'Unavailable' : '+ Add to Bag'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
