import React from 'react';

/**
 * TechMart — Product Sort Control Component
 * Synchronized with backend query parameters supported by productService.js
 */
export default function SortControl({ value = 'featured', onChange }) {
  return (
    <select
      className="sort-select-box"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label="Sort products by"
    >
      <option value="featured">Sort by: Featured</option>
      <option value="price-asc">Price: Low to High</option>
      <option value="price-desc">Price: High to Low</option>
      <option value="rating-desc">Highest Rated</option>
      <option value="newest">Newest Arrivals</option>
      <option value="name-asc">Alphabetical: A to Z</option>
    </select>
  );
}
