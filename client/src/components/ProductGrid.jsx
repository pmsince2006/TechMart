import React from 'react';
import ProductCard from './ProductCard.jsx';

/**
 * TechMart — Responsive Product Grid Component
 * Manages loading skeletons, error recovery, empty states, and card rendering
 */
export default function ProductGrid({ products = [], loading = false, error = null, onRetry }) {
  if (loading) {
    return (
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
        gap: '1.75rem',
        margin: '2rem 0'
      }}>
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div
            key={n}
            style={{
              height: '380px',
              backgroundColor: 'var(--bg-subtle)',
              borderRadius: '4px',
              border: '1px solid var(--color-border)',
              display: 'flex',
              flexDirection: 'column',
              padding: '1rem',
              gap: '1rem',
              opacity: 0.6
            }}
          >
            <div style={{ flex: 1, backgroundColor: '#E8E8E6', borderRadius: '3px' }} />
            <div style={{ height: '18px', width: '60%', backgroundColor: '#E8E8E6' }} />
            <div style={{ height: '24px', width: '40%', backgroundColor: '#E8E8E6' }} />
            <div style={{ height: '36px', width: '100%', backgroundColor: '#E8E8E6' }} />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div style={{
        textAlign: 'center',
        padding: '3rem 1.5rem',
        backgroundColor: '#FEF2F2',
        border: '1px solid #FECACA',
        borderRadius: '6px',
        margin: '2rem 0',
        color: '#991B1B'
      }}>
        <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>⚠️</div>
        <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>Failed to Load Products</h3>
        <p style={{ fontSize: '0.9rem', marginBottom: '1.5rem' }}>{error}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="btn-primary"
            style={{ padding: '0.5rem 1.25rem', fontSize: '0.85rem' }}
          >
            Retry Connection
          </button>
        )}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div style={{
        textAlign: 'center',
        padding: '4rem 1.5rem',
        border: '1px dashed var(--color-border)',
        borderRadius: '6px',
        backgroundColor: 'var(--bg-subtle)',
        margin: '2rem 0'
      }}>
        <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🔍</div>
        <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.4rem', marginBottom: '0.5rem' }}>
          No Products Found
        </h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', maxWidth: '400px', margin: '0 auto' }}>
          We could not find any products matching your current search or filter criteria. Try adjusting your search term or clearing filters.
        </p>
      </div>
    );
  }

  return (
    <div className="products-grid">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
