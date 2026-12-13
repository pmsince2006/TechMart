import React from 'react';
import { Link, useLocation } from 'react-router-dom';

/**
 * TechMart — Reusable Category & Feature Placeholder Component
 * 
 * Demonstrates:
 * - Reusable functional component accepting props
 * - Default props pattern
 * - useLocation hook from React Router to inspect current URL path
 * - Semantic UI presentation matching TechMart design language
 */
export default function Placeholder({
  title,
  badgeText = 'Coming in Stage 4',
  description
}) {
  const location = useLocation();

  // If title prop is omitted, derive readable name from current route pathname
  const pageTitle = title || location.pathname.replace('/', '').replace(/-/g, ' ').toUpperCase();
  const pageDesc = description || `The ${pageTitle} catalogue view is scheduled for full component migration in the next development phase.`;

  return (
    <div className="placeholder-page container">
      <div className="placeholder-card">
        <span className="placeholder-badge">{badgeText}</span>
        <h1 className="placeholder-title">{pageTitle}</h1>
        <p className="placeholder-desc">{pageDesc}</p>
        
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
          <Link to="/" className="btn-primary">
            &larr; Return to Home
          </Link>
          <a
            href="/clothing"
            className="btn-secondary"
            title="View legacy HTML version"
          >
            Legacy Storefront
          </a>
        </div>

        <div style={{
          marginTop: '2rem',
          paddingTop: '1.5rem',
          borderTop: '1px solid var(--color-border)',
          fontSize: '0.85rem',
          color: 'var(--text-light)'
        }}>
          Current Route: <code>{location.pathname}</code> &bull; Architecture: React Router v6 SPA
        </div>
      </div>
    </div>
  );
}
