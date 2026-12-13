import React from 'react';

/**
 * TechMart — Product Catalogue Pagination Component
 */
export default function Pagination({ currentPage = 1, totalPages = 1, onPageChange }) {
  if (totalPages <= 1) return null;

  const pages = [];
  for (let i = 1; i <= totalPages; i++) {
    pages.push(i);
  }

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      gap: '0.5rem',
      marginTop: '2.5rem',
      marginBottom: '1rem'
    }}>
      <button
        type="button"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
        style={{
          padding: '6px 14px',
          border: '1px solid var(--color-border)',
          borderRadius: '4px',
          backgroundColor: '#FFFFFF',
          cursor: currentPage <= 1 ? 'not-allowed' : 'pointer',
          opacity: currentPage <= 1 ? 0.4 : 1,
          fontSize: '0.85rem'
        }}
      >
        &larr; Prev
      </button>

      {pages.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onPageChange(p)}
          style={{
            padding: '6px 12px',
            border: '1px solid',
            borderColor: currentPage === p ? 'var(--bg-dark)' : 'var(--color-border)',
            borderRadius: '4px',
            backgroundColor: currentPage === p ? 'var(--bg-dark)' : '#FFFFFF',
            color: currentPage === p ? '#FFFFFF' : 'var(--text-main)',
            fontWeight: currentPage === p ? 700 : 400,
            cursor: 'pointer',
            fontSize: '0.85rem'
          }}
        >
          {p}
        </button>
      ))}

      <button
        type="button"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages}
        style={{
          padding: '6px 14px',
          border: '1px solid var(--color-border)',
          borderRadius: '4px',
          backgroundColor: '#FFFFFF',
          cursor: currentPage >= totalPages ? 'not-allowed' : 'pointer',
          opacity: currentPage >= totalPages ? 0.4 : 1,
          fontSize: '0.85rem'
        }}
      >
        Next &rarr;
      </button>
    </div>
  );
}
