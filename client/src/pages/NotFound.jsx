import React from 'react';
import { Link, useLocation } from 'react-router-dom';

/**
 * TechMart — 404 Not Found Page Component
 * 
 * Demonstrates:
 * - Catch-all route handling in React Router
 * - useLocation hook to display the attempted non-existent URL
 * - User recovery navigation
 */
export default function NotFound() {
  const location = useLocation();

  return (
    <div className="placeholder-page container">
      <div className="placeholder-card" style={{ borderColor: 'var(--color-border)' }}>
        <span className="placeholder-badge" style={{ backgroundColor: 'var(--color-sale, #D03B3B)' }}>
          404 Error
        </span>
        <h1 className="placeholder-title">Page Not Found</h1>
        <p className="placeholder-desc">
          We could not locate the requested resource at <code>{location.pathname}</code>.
          Please check the URL or return to our homepage.
        </p>
        <Link to="/" className="btn-primary">
          &larr; Return to Storefront
        </Link>
      </div>
    </div>
  );
}
