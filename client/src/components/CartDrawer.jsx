import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../hooks/useCart.js';

/**
 * TechMart — Interactive Shopping Cart Drawer Component
 * 
 * Demonstrates:
 * - Direct integration with CartContext useReducer state
 * - Derived totals and dynamic free shipping progress meter
 * - Quantity manipulation and size variant display
 * - Keyboard (Escape) and backdrop dismissibility
 */
export default function CartDrawer() {
  const {
    isCartOpen,
    closeCart,
    items,
    totalItems,
    totalPrice,
    isEmpty,
    updateQuantity,
    removeFromCart,
    clearCart
  } = useCart();

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isCartOpen) {
        closeCart();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCartOpen, closeCart]);

  if (!isCartOpen) return null;

  const formatINR = (amt) => '₹' + Number(amt || 0).toLocaleString('en-IN');
  const FREE_SHIPPING_THRESHOLD = 3000;
  const freeShippingProgress = Math.min(100, (totalPrice / FREE_SHIPPING_THRESHOLD) * 100);
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - totalPrice);

  return (
    <>
      {/* Backdrop Overlay */}
      <div
        className="cart-drawer-backdrop"
        onClick={closeCart}
        aria-hidden="true"
      />

      {/* Slide-out Drawer Panel */}
      <aside
        className="cart-drawer"
        role="dialog"
        aria-label="Shopping Cart Bag"
        aria-modal="true"
      >
        {/* Drawer Header */}
        <div className="cart-drawer-header">
          <h3>Shopping Bag ({totalItems})</h3>
          <button
            type="button"
            className="cart-drawer-close"
            onClick={closeCart}
            aria-label="Close Shopping Bag"
          >
            ✕
          </button>
        </div>

        {/* Drawer Body */}
        <div className="cart-drawer-body">
          {/* Free Shipping Meter */}
          <div className="free-shipping-meter">
            {remainingForFreeShipping > 0 ? (
              <span>Add <strong>{formatINR(remainingForFreeShipping)}</strong> more for <strong>FREE Delivery</strong></span>
            ) : (
              <span>🎉 Congratulations! Your order qualifies for <strong>FREE Delivery</strong></span>
            )}
            <div className="meter-bar">
              <div className="meter-fill" style={{ width: `${freeShippingProgress}%` }} />
            </div>
          </div>

          {/* Cart Item Cards */}
          {isEmpty ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>🛍️</div>
              <h4 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.2rem', color: 'var(--text-main)', marginBottom: '0.5rem' }}>
                Your bag is empty
              </h4>
              <p style={{ fontSize: '0.85rem', marginBottom: '1.5rem' }}>
                Discover our curated collection of electronics, minimal apparel, and home essentials.
              </p>
              <button
                type="button"
                onClick={closeCart}
                className="btn-primary"
                style={{ padding: '0.5rem 1.25rem', fontSize: '0.8rem' }}
              >
                Start Shopping
              </button>
            </div>
          ) : (
            <div>
              {items.map((item) => (
                <div key={item.id + (item.size || '')} className="cart-item-card">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="cart-item-thumb"
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                  <div className="cart-item-info">
                    <div>
                      <div className="cart-item-name">{item.name}</div>
                      {item.size && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          Size: <strong>{item.size}</strong>
                        </div>
                      )}
                      <div className="cart-item-price">{formatINR(item.price)} each</div>
                    </div>

                    <div className="cart-item-controls">
                      {/* Quantity Stepper */}
                      <div className="qty-stepper">
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() => updateQuantity(item.id, item.quantity - 1, item.size)}
                          aria-label="Decrease quantity"
                        >
                          −
                        </button>
                        <span className="qty-value">{item.quantity}</span>
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() => updateQuantity(item.id, item.quantity + 1, item.size)}
                          aria-label="Increase quantity"
                        >
                          +
                        </button>
                      </div>

                      {/* Subtotal */}
                      <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                        {formatINR(item.price * item.quantity)}
                      </div>

                      {/* Remove Button */}
                      <button
                        type="button"
                        className="cart-item-remove-btn"
                        onClick={() => removeFromCart(item.id, item.size)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        {!isEmpty && (
          <div className="cart-drawer-footer">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.5rem' }}>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Subtotal</span>
              <span style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--text-main)' }}>
                {formatINR(totalPrice)}
              </span>
            </div>

            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '0 0 1rem' }}>
              Taxes, shipping, and promotional discounts calculated during final checkout.
            </p>

            <Link
              to="/checkout"
              onClick={closeCart}
              className="add-to-cart-btn"
              style={{
                display: 'block',
                width: '100%',
                textAlign: 'center',
                textDecoration: 'none',
                padding: '10px 12px',
                fontSize: '0.95rem',
                fontWeight: 700,
                marginBottom: '0.65rem'
              }}
            >
              Proceed to Checkout →
            </Link>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                onClick={clearCart}
                style={{
                  flex: 1,
                  padding: '9px 12px',
                  border: '1px solid var(--color-border)',
                  backgroundColor: '#FFFFFF',
                  borderRadius: '3px',
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  color: '#DC2626'
                }}
              >
                Clear Bag
              </button>
              <button
                type="button"
                onClick={closeCart}
                className="btn-primary"
                style={{
                  flex: 2,
                  padding: '9px 12px',
                  fontSize: '0.8rem',
                  textAlign: 'center'
                }}
              >
                Continue Shopping
              </button>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
