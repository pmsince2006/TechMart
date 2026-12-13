import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useCart } from '../hooks/useCart.js';
import { useWishlist } from '../hooks/useWishlist.js';
import { useAuth } from '../hooks/useAuth.js';

/**
 * TechMart — Product Card Component
 * 
 * Demonstrates:
 * - Direct navigation to /products/:id via image & title Links
 * - Controlled size selection for apparel
 * - Graceful image error fallback handling
 * - Integration with CartContext via useCart() hook
 * - Integration with WishlistContext via useWishlist() hook
 * - Transient "Added" visual feedback animation
 * - Out-of-stock disabled state handling
 */
export default function ProductCard({ product }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { isAuthenticated } = useAuth();

  const [imgError, setImgError] = useState(false);
  const [selectedSize, setSelectedSize] = useState(
    Array.isArray(product.sizes) && product.sizes.length > 0 ? product.sizes[0] : null
  );
  const [addedAnimation, setAddedAnimation] = useState(false);

  const formatINR = (amt) => '₹' + Number(amt || 0).toLocaleString('en-IN');
  const savedInWishlist = isInWishlist(product.id);

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!product.inStock) return;
    addToCart(product, 1, selectedSize);

    setAddedAnimation(true);
    setTimeout(() => {
      setAddedAnimation(false);
    }, 1200);
  };

  const handleWishlistToggle = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }
    await toggleWishlist(product);
  };

  return (
    <article className="product-card" data-product-id={product.id}>
      <div className="product-media-box" style={{ position: 'relative' }}>
        {/* Badges */}
        {product.badge && <span className="product-badge-pill">{product.badge}</span>}
        {!product.inStock && <span className="product-out-of-stock-pill">Out of Stock</span>}

        {/* Wishlist Heart Toggle Button */}
        <button
          type="button"
          onClick={handleWishlistToggle}
          style={{
            position: 'absolute',
            top: '0.65rem',
            right: '0.65rem',
            zIndex: 3,
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            backgroundColor: 'rgba(255, 255, 255, 0.92)',
            border: savedInWishlist ? '1px solid #FECACA' : '1px solid rgba(0, 0, 0, 0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            fontSize: '1rem',
            color: savedInWishlist ? '#EF4444' : '#666',
            boxShadow: '0 2px 5px rgba(0, 0, 0, 0.06)',
            transition: 'all 0.15s ease'
          }}
          aria-label={savedInWishlist ? 'Remove from wishlist' : 'Save to wishlist'}
          title={savedInWishlist ? 'Remove from wishlist' : 'Save to wishlist'}
        >
          {savedInWishlist ? '♥' : '♡'}
        </button>

        {/* Product Image with Fallback wrapped in Link */}
        <Link
          to={`/products/${product.id}`}
          style={{ display: 'block', width: '100%', height: '100%', textDecoration: 'none' }}
          aria-label={`View details for ${product.name}`}
        >
          {!imgError && product.image ? (
            <img
              src={product.image}
              alt={product.name}
              loading="lazy"
              onError={() => setImgError(true)}
            />
          ) : (
            <div style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#F0F0EE',
              color: '#888',
              fontSize: '0.8rem',
              textAlign: 'center',
              padding: '1rem'
            }}>
              <span style={{ fontSize: '1.5rem', marginBottom: '4px' }}>📦</span>
              <span>{product.name}</span>
            </div>
          )}
        </Link>
      </div>

      <div className="product-details">
        <div>
          <div className="product-category-tag">
            {product.subcategory || product.department || product.category}
          </div>
          <Link
            to={`/products/${product.id}`}
            style={{ textDecoration: 'none', color: 'inherit' }}
          >
            <h3 className="product-title" title={product.name}>
              {product.name}
            </h3>
          </Link>

          {/* Rating */}
          <div className="product-rating">
            <span>★</span>
            <span style={{ fontWeight: 600 }}>{Number(product.rating || 5).toFixed(1)}</span>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
              ({product.reviewsCount || 0})
            </span>
          </div>

          {/* Pricing */}
          <div className="product-pricing">
            <span className="current-price">{formatINR(product.price)}</span>
            {product.originalPrice && (
              <span className="original-price">{formatINR(product.originalPrice)}</span>
            )}
            {product.discount && (
              <span className="discount-tag">{product.discount}</span>
            )}
          </div>

          {/* Size Variant Selector for Apparel */}
          {Array.isArray(product.sizes) && product.sizes.length > 0 && (
            <div className="size-selector-row">
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Size:
              </span>
              {product.sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`size-pill ${selectedSize === s ? 'active' : ''}`}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setSelectedSize(s);
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Action Button */}
        <button
          type="button"
          className="add-to-cart-btn"
          onClick={handleAddToCart}
          disabled={!product.inStock}
          style={{
            backgroundColor: addedAnimation ? '#166534' : undefined
          }}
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
      </div>
    </article>
  );
}
