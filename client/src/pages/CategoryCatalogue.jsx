import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api.js';
import ProductCard from '../components/ProductCard.jsx';

/**
 * TechMart — Category Catalogue Component
 * Unified, high-fidelity category layout matching Screenshots 4, 5, 6, and 7:
 * - Shared Header and breadcrumb navigation
 * - Category heading and editorial subtitle
 * - Left-side functional filter sidebar with live product counts and Clear All
 * - Working catalogue toolbar with search, total count, and sort control
 * - Responsive 4-column product grid with target card proportions
 */

const PRICE_RANGE_CONFIGS = {
  Electronics: [
    { id: 'under-10k', label: 'Under ₹10,000', min: 0, max: 9999 },
    { id: '10k-25k', label: '₹10,000–₹25,000', min: 10000, max: 25000 },
    { id: 'over-25k', label: 'Over ₹25,000', min: 25001, max: Infinity }
  ],
  Clothing: [
    { id: 'under-1500', label: 'Under ₹1,500', min: 0, max: 1499 },
    { id: '1500-2500', label: '₹1,500–₹2,500', min: 1500, max: 2500 },
    { id: 'over-2500', label: 'Over ₹2,500', min: 2501, max: Infinity }
  ],
  'Home & Kitchen': [
    { id: 'under-3000', label: 'Under ₹3,000', min: 0, max: 2999 },
    { id: '3000-7999', label: '₹3,000–₹7,999', min: 3000, max: 7999 }
  ],
  'Beauty & Personal Care': [
    { id: 'under-3000', label: 'Under ₹3,000', min: 0, max: 2999 },
    { id: '3000-7999', label: '₹3,000–₹7,999', min: 3000, max: 7999 }
  ]
};

export default function CategoryCatalogue({
  categoryKey = 'Electronics',
  isClothing = false,
  breadcrumb = 'Electronics',
  title = 'Electronics',
  subtitle = 'Hi-fi acoustics, precision computing, 4K displays, and minimalist personal tech engineered for longevity.',
  searchPlaceholder = 'Search electronics by name or spec...'
}) {
  const [allProducts, setAllProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filter and sort states
  const [search, setSearch] = useState('');
  const [selectedSubcategories, setSelectedSubcategories] = useState([]);
  const [selectedDepartments, setSelectedDepartments] = useState([]);
  const [selectedClothingTypes, setSelectedClothingTypes] = useState([]);
  const [selectedPriceRanges, setSelectedPriceRanges] = useState([]);
  const [sortBy, setSortBy] = useState('featured');

  const fetchCategoryProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (isClothing) {
        const data = await api.get('/api/clothing');
        setAllProducts(Array.isArray(data) ? data : (data?.data || []));
      } else {
        const data = await api.get(`/api/products?category=${encodeURIComponent(categoryKey)}&limit=100`);
        setAllProducts(Array.isArray(data) ? data : (data?.data || []));
      }
    } catch (err) {
      console.warn('CategoryCatalogue fetch error:', err.message);
      setError(err.message || 'Unable to load category catalogue.');
      setAllProducts([]);
    } finally {
      setLoading(false);
    }
  }, [categoryKey, isClothing]);

  useEffect(() => {
    fetchCategoryProducts();
    // Reset filters when changing category route
    setSelectedSubcategories([]);
    setSelectedDepartments([]);
    setSelectedClothingTypes([]);
    setSelectedPriceRanges([]);
    setSearch('');
    setSortBy('featured');
  }, [fetchCategoryProducts]);

  // Derived filter categories for non-clothing (subcategories)
  const availableSubcategories = useMemo(() => {
    const counts = {};
    allProducts.forEach((p) => {
      const s = p.subcategory || p.department || 'Other';
      counts[s] = (counts[s] || 0) + 1;
    });
    return Object.keys(counts).sort().map((name) => ({
      name,
      count: counts[name]
    }));
  }, [allProducts]);

  // Derived filter categories for clothing (departments)
  const availableDepartments = useMemo(() => {
    if (!isClothing) return [];
    const counts = {};
    allProducts.forEach((p) => {
      if (p.department) {
        counts[p.department] = (counts[p.department] || 0) + 1;
      }
    });
    return Object.keys(counts).sort().map((name) => ({
      name,
      count: counts[name]
    }));
  }, [allProducts, isClothing]);

  // Derived filter categories for clothing (clothing types)
  const availableClothingTypes = useMemo(() => {
    if (!isClothing) return [];
    const counts = {};
    allProducts.forEach((p) => {
      const t = p.clothingType || p.type;
      if (t) {
        counts[t] = (counts[t] || 0) + 1;
      }
    });
    return Object.keys(counts).sort().map((name) => ({
      name,
      count: counts[name]
    }));
  }, [allProducts, isClothing]);

  // Price ranges configured for this category with real counts
  const availablePriceRanges = useMemo(() => {
    const config = PRICE_RANGE_CONFIGS[isClothing ? 'Clothing' : categoryKey] || [
      { id: 'under-3000', label: 'Under ₹3,000', min: 0, max: 2999 },
      { id: '3000-7999', label: '₹3,000–₹7,999', min: 3000, max: 7999 }
    ];

    return config.map((range) => {
      const count = allProducts.filter((p) => p.price >= range.min && p.price <= range.max).length;
      return {
        ...range,
        count
      };
    });
  }, [allProducts, categoryKey, isClothing]);

  // Toggle helpers
  const toggleSubcategory = (name) => {
    setSelectedSubcategories((prev) =>
      prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]
    );
  };

  const toggleDepartment = (name) => {
    setSelectedDepartments((prev) =>
      prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]
    );
  };

  const toggleClothingType = (name) => {
    setSelectedClothingTypes((prev) =>
      prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]
    );
  };

  const togglePriceRange = (id) => {
    setSelectedPriceRanges((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const clearAllFilters = () => {
    setSelectedSubcategories([]);
    setSelectedDepartments([]);
    setSelectedClothingTypes([]);
    setSelectedPriceRanges([]);
    setSearch('');
  };

  const hasActiveFilters =
    selectedSubcategories.length > 0 ||
    selectedDepartments.length > 0 ||
    selectedClothingTypes.length > 0 ||
    selectedPriceRanges.length > 0 ||
    search.trim().length > 0;

  // Filtered and sorted products
  const filteredProducts = useMemo(() => {
    let result = [...allProducts];

    // 1. Search Query
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.name?.toLowerCase().includes(q) ||
          p.subcategory?.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q) ||
          p.clothingType?.toLowerCase().includes(q)
      );
    }

    // 2. Subcategory / Department filter (non-clothing)
    if (!isClothing && selectedSubcategories.length > 0) {
      result = result.filter((p) =>
        selectedSubcategories.includes(p.subcategory || p.department)
      );
    }

    // 3. Clothing Department
    if (isClothing && selectedDepartments.length > 0) {
      result = result.filter((p) => selectedDepartments.includes(p.department));
    }

    // 4. Clothing Type
    if (isClothing && selectedClothingTypes.length > 0) {
      result = result.filter((p) =>
        selectedClothingTypes.includes(p.clothingType || p.type)
      );
    }

    // 5. Price Range
    if (selectedPriceRanges.length > 0) {
      const activeRanges = availablePriceRanges.filter((r) =>
        selectedPriceRanges.includes(r.id)
      );
      result = result.filter((p) =>
        activeRanges.some((r) => p.price >= r.min && p.price <= r.max)
      );
    }

    // 6. Sorting
    switch (sortBy) {
      case 'price-asc':
        result.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        result.sort((a, b) => b.price - a.price);
        break;
      case 'rating-desc':
        result.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        break;
      case 'name-asc':
        result.sort((a, b) => a.name.localeCompare(b.name));
        break;
      default:
        // 'featured' / natural
        break;
    }

    return result;
  }, [
    allProducts,
    search,
    selectedSubcategories,
    selectedDepartments,
    selectedClothingTypes,
    selectedPriceRanges,
    availablePriceRanges,
    sortBy,
    isClothing
  ]);

  return (
    <div className="category-page-wrapper">
      <div className="category-container-wide">
        {/* A. Breadcrumb Row matching target screenshots */}
        <nav aria-label="Breadcrumb" className="category-breadcrumb">
          <Link to="/" className="breadcrumb-link">
            Home
          </Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">{breadcrumb}</span>
        </nav>

        {/* B. Category Heading Section */}
        <div className="category-heading-section">
          <h1 className="category-title">{title}</h1>
          <p className="category-subtitle">{subtitle}</p>
        </div>

        {/* Horizontal Divider */}
        <hr className="category-section-divider" />

        {/* C. Two-Column Layout: Filter Sidebar + Catalogue Grid */}
        <div className="category-layout-grid">
          {/* Left-Side Filter Sidebar matching Screenshots 4, 5, 6, 7 */}
          <aside className="category-filter-sidebar">
            <div className="filter-header-row">
              <span className="filter-header-title">FILTERS</span>
              {hasActiveFilters && (
                <button
                  type="button"
                  className="filter-clear-all-btn"
                  onClick={clearAllFilters}
                >
                  Clear all
                </button>
              )}
            </div>

            {/* Non-clothing: Product Category / Department Filter Group */}
            {!isClothing && availableSubcategories.length > 0 && (
              <div className="filter-group">
                <h4 className="filter-group-heading">
                  {categoryKey === 'Electronics' ? 'Product Category' : 'Department'}
                </h4>
                <div className="filter-checkbox-list">
                  {availableSubcategories.map((subcat) => (
                    <label key={subcat.name} className="filter-checkbox-label">
                      <div className="filter-checkbox-left">
                        <input
                          type="checkbox"
                          className="filter-checkbox-input"
                          checked={selectedSubcategories.includes(subcat.name)}
                          onChange={() => toggleSubcategory(subcat.name)}
                        />
                        <span className="filter-checkbox-name">{subcat.name}</span>
                      </div>
                      <span className="filter-checkbox-count">{subcat.count}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Clothing: Department Filter Group */}
            {isClothing && availableDepartments.length > 0 && (
              <div className="filter-group">
                <h4 className="filter-group-heading">Department</h4>
                <div className="filter-checkbox-list">
                  {availableDepartments.map((dept) => (
                    <label key={dept.name} className="filter-checkbox-label">
                      <div className="filter-checkbox-left">
                        <input
                          type="checkbox"
                          className="filter-checkbox-input"
                          checked={selectedDepartments.includes(dept.name)}
                          onChange={() => toggleDepartment(dept.name)}
                        />
                        <span className="filter-checkbox-name">{dept.name}</span>
                      </div>
                      <span className="filter-checkbox-count">{dept.count}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Clothing: Clothing Type Filter Group */}
            {isClothing && availableClothingTypes.length > 0 && (
              <div className="filter-group">
                <hr className="filter-group-divider" />
                <h4 className="filter-group-heading">Clothing Type</h4>
                <div className="filter-checkbox-list">
                  {availableClothingTypes.map((type) => (
                    <label key={type.name} className="filter-checkbox-label">
                      <div className="filter-checkbox-left">
                        <input
                          type="checkbox"
                          className="filter-checkbox-input"
                          checked={selectedClothingTypes.includes(type.name)}
                          onChange={() => toggleClothingType(type.name)}
                        />
                        <span className="filter-checkbox-name">{type.name}</span>
                      </div>
                      <span className="filter-checkbox-count">{type.count}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Price Range Filter Group */}
            <div className="filter-group">
              <hr className="filter-group-divider" />
              <h4 className="filter-group-heading">Price Range</h4>
              <div className="filter-checkbox-list">
                {availablePriceRanges.map((range) => (
                  <label key={range.id} className="filter-checkbox-label">
                    <div className="filter-checkbox-left">
                      <input
                        type="checkbox"
                        className="filter-checkbox-input"
                        checked={selectedPriceRanges.includes(range.id)}
                        onChange={() => togglePriceRange(range.id)}
                      />
                      <span className="filter-checkbox-name">{range.label}</span>
                    </div>
                    {range.count !== undefined && (
                      <span className="filter-checkbox-count">{range.count}</span>
                    )}
                  </label>
                ))}
              </div>
            </div>
          </aside>

          {/* Right-Side Product Catalogue */}
          <main className="category-catalogue-main">
            {/* E. Product Catalogue Toolbar matching Target References */}
            <div className="category-catalogue-toolbar">
              {/* Search input with pill styling */}
              <div className="category-search-wrapper">
                <svg
                  className="category-search-icon"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="text"
                  className="category-search-field"
                  placeholder={searchPlaceholder}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Filter category products by name"
                />
              </div>

              {/* Total count and Sort dropdown */}
              <div className="category-toolbar-actions">
                <span className="category-result-counter">
                  Showing {filteredProducts.length} of {allProducts.length} products
                </span>

                <div className="category-sort-group">
                  <label htmlFor="cat-sort-select" className="category-sort-label">
                    SORT:
                  </label>
                  <select
                    id="cat-sort-select"
                    className="category-sort-select"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                  >
                    <option value="featured">
                      {isClothing ? 'Recommended' : 'Featured First'}
                    </option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                    <option value="rating-desc">Rating: High to Low</option>
                    <option value="name-asc">Name: A to Z</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Subtle Divider below toolbar */}
            <hr className="category-toolbar-divider" />

            {/* F. Product Cards and Grid */}
            {loading ? (
              <div style={{ padding: '4rem 0', textAlign: 'center' }}>
                <div className="spinner" style={{ margin: '0 auto 1rem' }} />
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  Loading {title} catalogue...
                </p>
              </div>
            ) : error ? (
              <div className="alert-box error" style={{ margin: '2rem 0' }}>
                <p>{error}</p>
                <button
                  type="button"
                  onClick={fetchCategoryProducts}
                  className="btn-secondary"
                  style={{ marginTop: '0.75rem' }}
                >
                  Retry Loading
                </button>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="category-empty-state">
                <h3 className="empty-state-title">No products found</h3>
                <p className="empty-state-text">
                  We couldn't find any products matching your current filters.
                </p>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="btn-secondary"
                  style={{ marginTop: '1rem' }}
                >
                  Clear all filters
                </button>
              </div>
            ) : (
              <div className="category-product-grid-4col">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
