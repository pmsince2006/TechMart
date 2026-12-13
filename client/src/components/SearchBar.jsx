import React, { useState, useEffect } from 'react';

/**
 * TechMart — Debounced Search Bar Component
 * 
 * Demonstrates:
 * - Controlled input with useEffect-based debouncing (300ms delay)
 * - Avoids firing excessive backend API queries on every keystroke
 * - Instant clear button
 */
export default function SearchBar({ value = '', onChange, placeholder = 'Search products...' }) {
  const [searchTerm, setSearchTerm] = useState(value);

  // Sync internal state if parent value changes externally
  useEffect(() => {
    setSearchTerm(value);
  }, [value]);

  // Debounce notification to parent
  useEffect(() => {
    const handler = setTimeout(() => {
      if (searchTerm !== value) {
        onChange(searchTerm);
      }
    }, 300);

    return () => {
      clearTimeout(handler);
    };
  }, [searchTerm, value, onChange]);

  const handleClear = () => {
    setSearchTerm('');
    onChange('');
  };

  return (
    <div className="search-input-box">
      <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>🔍</span>
      <input
        type="text"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
      {searchTerm && (
        <button
          type="button"
          onClick={handleClear}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '2px 6px' }}
          aria-label="Clear search"
        >
          ✕
        </button>
      )}
    </div>
  );
}
