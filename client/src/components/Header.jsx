import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useCart } from '../hooks/useCart.js';
import { useWishlist } from '../hooks/useWishlist.js';

/**
 * TechMart — Main Header Component
 * Refined to match Screenshot 2 design specification:
 * - Refined serif brand wordmark
 * - Centered navigation with active indicator
 * - Search input pill on right
 * - Wishlist, cart drawer trigger, and user account/login controls
 * - Strictly non-sticky (scrolls normally with document)
 */
export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const { user, isAuthenticated, logout } = useAuth();
  const { totalItems, openCart } = useCart();
  const { totalWishlistItems } = useWishlist();

  const toggleMobileMenu = () => {
    setMobileMenuOpen((prev) => !prev);
  };

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
  };

  const handleLogout = async () => {
    closeMobileMenu();
    await logout();
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      closeMobileMenu();
      navigate(`/?search=${encodeURIComponent(searchQuery.trim())}#catalogue`);
    }
  };

  return (
    <header className="site-header">
      <div className="header-container">
        {/* Left: Refined Serif Brand Wordmark */}
        <Link to="/" className="brand-logo" onClick={closeMobileMenu}>
          TECHMART
        </Link>

        {/* Center: Desktop Navigation Bar */}
        <Navbar onNavClick={closeMobileMenu} />

        {/* Right: Search Input, Wishlist, Bag, and Account */}
        <div className="header-actions">
          {/* Search Input Pill matching Screenshot 2 */}
          <form className="header-search-form" onSubmit={handleSearchSubmit}>
            <input
              type="text"
              className="header-search-input"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search products"
            />
            <button type="submit" className="header-search-btn" aria-label="Submit search">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
            </button>
          </form>

          {/* Wishlist Link with Outline Heart */}
          <Link
            to="/wishlist"
            className="header-icon-btn"
            onClick={closeMobileMenu}
            aria-label={`Wishlist with ${totalWishlistItems} saved items`}
            title="Wishlist"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill={totalWishlistItems > 0 ? "#EF4444" : "none"} stroke={totalWishlistItems > 0 ? "#EF4444" : "currentColor"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
            {isAuthenticated && totalWishlistItems > 0 && (
              <span className="header-badge-count" style={{ backgroundColor: '#EF4444' }}>
                {totalWishlistItems}
              </span>
            )}
          </Link>

          {/* Shopping Bag Trigger Button */}
          <button
            type="button"
            onClick={openCart}
            className="header-icon-btn"
            aria-label={`Open shopping bag with ${totalItems} items`}
            title="Shopping Bag"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <path d="M16 10a4 4 0 0 1-8 0"></path>
            </svg>
            <span className="header-badge-count">
              {totalItems}
            </span>
          </button>

          {/* Account / Login Controls */}
          {isAuthenticated ? (
            <div className="header-user-menu" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.65rem' }}>
              <Link
                to="/profile"
                className="header-icon-btn"
                style={{ fontWeight: 500 }}
                onClick={closeMobileMenu}
                title="Account Profile"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
                <span>{user?.name?.split(' ')[0] || 'Profile'}</span>
              </Link>
              <Link
                to="/orders"
                className="header-icon-btn"
                style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}
                onClick={closeMobileMenu}
              >
                Orders
              </Link>
              {user?.role === 'admin' && (
                <Link
                  to="/admin"
                  className="header-icon-btn"
                  style={{
                    backgroundColor: '#0F0F0F',
                    color: '#FFFFFF',
                    padding: '0.25rem 0.55rem',
                    fontSize: '0.72rem',
                    borderRadius: '3px',
                    letterSpacing: '0.04em'
                  }}
                  onClick={closeMobileMenu}
                >
                  Admin
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="header-icon-btn"
                style={{ fontSize: '0.8rem', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                Sign Out
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="header-icon-btn"
              onClick={closeMobileMenu}
              style={{ fontWeight: 500 }}
              title="Sign in to your account"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
              <span>Login</span>
            </Link>
          )}

          {/* Mobile Menu Hamburger Toggle */}
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={toggleMobileMenu}
            aria-label="Toggle Navigation Menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="mobile-nav-drawer" style={{
          backgroundColor: '#FFFFFF',
          borderBottom: '1px solid #E8E8E6',
          padding: '1.5rem 2rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem'
        }}>
          {/* Mobile Search Form */}
          <form className="header-search-form" onSubmit={handleSearchSubmit} style={{ width: '100%' }}>
            <input
              type="text"
              className="header-search-input"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ width: '100%' }}
              aria-label="Search products mobile"
            />
            <button type="submit" className="header-search-btn" aria-label="Submit search">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
            </button>
          </form>

          <Navbar onNavClick={closeMobileMenu} />

          <div style={{ paddingTop: '1rem', borderTop: '1px solid #E8E8E6', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <Link
              to="/wishlist"
              className="btn-auth"
              onClick={closeMobileMenu}
              style={{ textAlign: 'center', textDecoration: 'none' }}
            >
              Wishlist ({totalWishlistItems} saved)
            </Link>
            <button
              type="button"
              onClick={() => {
                closeMobileMenu();
                openCart();
              }}
              className="btn-auth"
              style={{ textAlign: 'center', cursor: 'pointer' }}
            >
              Shopping Bag ({totalItems} items)
            </button>
            {isAuthenticated ? (
              <>
                <Link to="/orders" className="btn-auth" onClick={closeMobileMenu} style={{ textAlign: 'center' }}>
                  My Orders
                </Link>
                <Link to="/profile" className="btn-auth" onClick={closeMobileMenu} style={{ textAlign: 'center' }}>
                  My Profile ({user?.name})
                </Link>
                {user?.role === 'admin' && (
                  <Link to="/admin" className="btn-auth" onClick={closeMobileMenu} style={{ textAlign: 'center', backgroundColor: '#0F0F0F', color: '#FFF' }}>
                    Admin Console
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn-auth"
                  style={{ textAlign: 'center', cursor: 'pointer' }}
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-auth" onClick={closeMobileMenu} style={{ textAlign: 'center' }}>
                  Login / Sign In
                </Link>
                <Link to="/register" className="btn-auth btn-auth-primary" onClick={closeMobileMenu} style={{ textAlign: 'center' }}>
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
