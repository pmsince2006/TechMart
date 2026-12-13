import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../services/api.js';
import ProductCard from '../components/ProductCard.jsx';

/**
 * TechMart — Storefront Homepage
 * Refined to match Screenshots 2, 4, and 6:
 * - Refined 2-column Hero with editorial lifestyle visual and floating card overlay
 * - 2x2 Shop by Category grid with high-resolution imagery and accurate department counts
 * - Curated Catalogue with 4 category showcase rows (Electronics, Clothing, Home & Kitchen, Personal & Beauty)
 * - Category filter pills and responsive sorting control
 * - Non-sticky layout with fluid responsive breakpoints
 */

const CATEGORY_CARDS = [
  {
    id: 'electronics',
    name: 'Electronics',
    link: '/electronics',
    itemCount: '10 ITEMS',
    image: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=800&q=80',
    categoryKey: 'Electronics'
  },
  {
    id: 'fashion',
    name: 'Fashion',
    link: '/clothing',
    itemCount: '16 ITEMS',
    image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=800&q=80',
    categoryKey: 'Fashion'
  },
  {
    id: 'home-kitchen',
    name: 'Home & Kitchen',
    link: '/home-kitchen',
    itemCount: '10 ITEMS',
    image: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80',
    categoryKey: 'Home & Kitchen'
  },
  {
    id: 'personal-beauty',
    name: 'Personal & Beauty Care',
    link: '/personal-beauty',
    itemCount: '9 ITEMS',
    image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=800&q=80',
    categoryKey: 'Beauty & Personal Care'
  }
];

const FILTER_TABS = [
  { key: 'All', label: 'All Products' },
  { key: 'Electronics', label: 'Electronics' },
  { key: 'Fashion', label: 'Fashion' },
  { key: 'Home & Kitchen', label: 'Home & Kitchen' },
  { key: 'Beauty & Care', label: 'Beauty & Care' }
];

export default function Home() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlSearch = searchParams.get('search') || '';

  const [products, setProducts] = useState([]);
  const [clothing, setClothing] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filter & sort state
  const [activeTab, setActiveTab] = useState('All');
  const [sortBy, setSortBy] = useState('featured');
  const [search, setSearch] = useState(urlSearch);

  useEffect(() => {
    if (urlSearch !== search) {
      setSearch(urlSearch);
    }
  }, [urlSearch]);

  const fetchStorefrontData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [productsData, clothingData] = await Promise.all([
        api.get('/api/products'),
        api.get('/api/clothing')
      ]);

      if (Array.isArray(productsData)) {
        setProducts(productsData);
      } else if (productsData && Array.isArray(productsData.data)) {
        setProducts(productsData.data);
      }

      if (Array.isArray(clothingData)) {
        setClothing(clothingData);
      } else if (clothingData && Array.isArray(clothingData.data)) {
        setClothing(clothingData.data);
      }
    } catch (err) {
      console.warn('Home fetch notice:', err.message);
      setError(err.message || 'Failed to load catalogue.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStorefrontData();
  }, [fetchStorefrontData]);

  // Sorting helper
  const sortList = useCallback((list, sortMode) => {
    const arr = [...list];
    switch (sortMode) {
      case 'price-asc':
        return arr.sort((a, b) => a.price - b.price);
      case 'price-desc':
        return arr.sort((a, b) => b.price - a.price);
      case 'rating-desc':
        return arr.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      case 'name-asc':
        return arr.sort((a, b) => a.name.localeCompare(b.name));
      default:
        // 'featured': default natural ordering
        return arr;
    }
  }, []);

  // Search filtering helper
  const filterList = useCallback((list, query) => {
    if (!query || !query.trim()) return list;
    const q = query.toLowerCase().trim();
    return list.filter(
      (p) =>
        p.name?.toLowerCase().includes(q) ||
        p.subcategory?.toLowerCase().includes(q) ||
        p.description?.toLowerCase().includes(q)
    );
  }, []);

  // Compute the 4 organized category showcases
  const categorySections = useMemo(() => {
    // 1. Electronics from products
    const electronicsRaw = products.filter((p) => p.category === 'Electronics');
    const electronicsFiltered = sortList(filterList(electronicsRaw, search), sortBy);

    // 2. Clothing from specialized clothing endpoint
    const clothingFiltered = sortList(filterList(clothing, search), sortBy);

    // 3. Home & Kitchen from products
    const homeRaw = products.filter((p) => p.category === 'Home & Kitchen');
    const homeFiltered = sortList(filterList(homeRaw, search), sortBy);

    // 4. Personal & Beauty Care from products
    const beautyRaw = products.filter((p) => p.category === 'Beauty & Personal Care');
    const beautyFiltered = sortList(filterList(beautyRaw, search), sortBy);

    return [
      {
        id: 'electronics',
        tabKey: 'Electronics',
        title: 'Electronics',
        link: '/electronics',
        totalCount: electronicsRaw.length,
        items: electronicsFiltered.slice(0, 4),
        hasMatches: electronicsFiltered.length > 0
      },
      {
        id: 'clothing',
        tabKey: 'Fashion',
        title: 'Clothing',
        link: '/clothing',
        totalCount: clothing.length,
        items: clothingFiltered.slice(0, 4),
        hasMatches: clothingFiltered.length > 0
      },
      {
        id: 'home-kitchen',
        tabKey: 'Home & Kitchen',
        title: 'Home & Kitchen',
        link: '/home-kitchen',
        totalCount: homeRaw.length,
        items: homeFiltered.slice(0, 4),
        hasMatches: homeFiltered.length > 0
      },
      {
        id: 'personal-beauty',
        tabKey: 'Beauty & Care',
        title: 'Personal & Beauty',
        link: '/personal-beauty',
        totalCount: beautyRaw.length,
        items: beautyFiltered.slice(0, 4),
        hasMatches: beautyFiltered.length > 0
      }
    ];
  }, [products, clothing, search, sortBy, sortList, filterList]);

  // Filter sections by active category tab if selected
  const displayedSections = useMemo(() => {
    if (activeTab === 'All') {
      return categorySections;
    }
    return categorySections.filter((sec) => sec.tabKey === activeTab);
  }, [categorySections, activeTab]);

  const totalMatchesCount = categorySections.reduce((acc, sec) => acc + sec.items.length, 0);

  const clearSearch = () => {
    setSearch('');
    setSearchParams({});
  };

  return (
    <div className="home-page">
      {/* 1. Hero Section matching Screenshot 2 */}
      <section className="hero-section">
        <div className="container">
          <div className="hero-grid">
            {/* Left Column: Editorial Headline & Actions */}
            <div className="hero-content">
              <p className="hero-subtitle">CURATED COLLECTION &bull; 2026</p>
              <h1 className="hero-title">
                Everything You Need.<br />
                <em>All in One Place.</em>
              </h1>
              <p className="hero-desc">
                Discover refined electronics, acoustic audio gear, and minimalist lifestyle essentials
                engineered with uncompromising precision and timeless aesthetics.
              </p>
              <div className="hero-actions">
                <Link to="/electronics" className="btn-hero-primary">
                  SHOP NOW
                </Link>
                <a href="#categories" className="btn-hero-secondary">
                  EXPLORE CATEGORIES
                </a>
              </div>
            </div>

            {/* Right Column: Lifestyle Editorial Image with Floating Card Overlay */}
            <div className="hero-visual">
              <div className="hero-image-wrapper">
                <img
                  src="https://loxi-store.netlify.app/Assets/shirts.jpeg"
                  alt="Contemporary Minimalist Tailoring"
                  className="hero-lifestyle-img"
                  loading="eager"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1000&q=80';
                  }}
                />
                <div className="hero-overlay-card">
                  <div className="hero-overlay-text">
                    <strong className="hero-overlay-title">Editorial Collection</strong>
                    <span className="hero-overlay-subtitle">Contemporary Minimalist Tailoring</span>
                  </div>
                  <span className="hero-overlay-pill">CURATED 2026</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Shop by Category Section matching Screenshot 4 */}
      <section id="categories" className="container" style={{ paddingTop: '4rem', paddingBottom: '3.5rem' }}>
        <div className="section-header" style={{ marginBottom: '2rem' }}>
          <h2 className="section-title">Shop by Category</h2>
          <p className="section-subtitle">
            Explore our carefully organized departments for tech, home, and daily lifestyle.
          </p>
        </div>

        <div className="category-grid-2x2">
          {CATEGORY_CARDS.map((cat) => (
            <Link to={cat.link} key={cat.id} className="category-card-item">
              <div className="category-card-media">
                <img src={cat.image} alt={cat.name} loading="lazy" />
              </div>
              <div className="category-card-footer">
                <span className="category-card-name">{cat.name}</span>
                <span className="category-card-count">{cat.itemCount}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Curated Catalogue / Featured Products Section matching Screenshot 6 */}
      <section id="catalogue" className="container" style={{ paddingTop: '2rem', paddingBottom: '1rem' }}>
        <div className="section-header" style={{ marginBottom: '1.75rem', textAlign: 'left' }}>
          <h2 className="section-title">Featured Products</h2>
          <p className="section-subtitle">Engineered for utility, longevity, and modern design standards.</p>
        </div>

        {/* Filter Pills & Sort Bar matching Screenshot 6 */}
        <div className="catalogue-filter-bar">
          <div className="catalogue-pills">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                className={`catalogue-tab-pill ${activeTab === tab.key ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.key)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="catalogue-controls">
            <div className="sort-by-wrapper">
              <label htmlFor="catalogue-sort" className="sort-by-label">SORT BY:</label>
              <select
                id="catalogue-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="sort-by-select"
              >
                <option value="featured">Featured First</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating-desc">Rating: High to Low</option>
                <option value="name-asc">Name: A to Z</option>
              </select>
            </div>
          </div>
        </div>

        {/* Search Notice / Active Filter Indicator if search query is active */}
        {search.trim() && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#F7F7F6',
            border: '1px solid #E8E8E6',
            padding: '0.65rem 1.25rem',
            borderRadius: '4px',
            marginBottom: '2rem',
            fontSize: '0.85rem'
          }}>
            <span>
              Filtering by: <strong>"{search}"</strong> ({totalMatchesCount} matches found)
            </span>
            <button
              type="button"
              onClick={clearSearch}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--accent-burgundy)',
                fontWeight: 600,
                cursor: 'pointer',
                fontSize: '0.82rem'
              }}
            >
              Clear Search &times;
            </button>
          </div>
        )}

        {/* Loading and Error States */}
        {loading ? (
          <div style={{ padding: '4rem 0', textAlign: 'center' }}>
            <div className="spinner" style={{ margin: '0 auto 1rem' }}></div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Loading live catalogue...</p>
          </div>
        ) : error ? (
          <div className="alert-box error" style={{ margin: '2rem 0' }}>
            <p>{error}</p>
            <button onClick={fetchStorefrontData} className="btn-secondary" style={{ marginTop: '0.75rem' }}>
              Retry Loading
            </button>
          </div>
        ) : totalMatchesCount === 0 ? (
          <div style={{
            padding: '4rem 2rem',
            textAlign: 'center',
            backgroundColor: 'var(--bg-subtle)',
            border: '1px dashed var(--color-border)',
            borderRadius: '6px'
          }}>
            <h3 style={{ marginBottom: '0.5rem', fontFamily: 'var(--font-serif)' }}>No products found</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: '1.25rem', fontSize: '0.9rem' }}>
              We couldn't find any products matching "{search}".
            </p>
            <button type="button" onClick={clearSearch} className="btn-secondary">
              View All Catalogue
            </button>
          </div>
        ) : (
          /* The Organized Four Category Showcase Rows */
          <div className="category-showcase-rows">
            {displayedSections.map((sec) => (
              sec.hasMatches && (
                <div key={sec.id} className="category-row-section" style={{ marginBottom: '3.5rem' }}>
                  <div className="category-row-header">
                    <h3 className="category-row-title">{sec.title}</h3>
                    <Link to={sec.link} className="category-row-link">
                      View All ({sec.totalCount}) &rarr;
                    </Link>
                  </div>

                  <div className="product-grid-4col">
                    {sec.items.map((prod) => (
                      <ProductCard key={prod.id} product={prod} />
                    ))}
                  </div>
                </div>
              )
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
