/**
 * TechMart — Universal Category Catalogue Controller
 * Powers dedicated category pages: Electronics, Home & Kitchen, and Personal & Beauty Care
 * Features: Dynamic Multi-Criteria Filtering, Live Search, Sorting, Quick View,
 * and Persistent Cart/Wishlist Synchronization with TechMart Storefront
 */

(function () {
  'use strict';

  // -------------------------------------------------------------
  // Configuration & State
  // -------------------------------------------------------------
  const pageCategory = document.body.getAttribute('data-category') || 'Electronics';
  const pageCategoryTitle = document.body.getAttribute('data-category-title') || pageCategory;

  const state = {
    allProducts: [],
    categoryProducts: [],
    filteredProducts: [],
    cart: [],
    wishlist: [],
    searchQuery: '',
    selectedSubcategories: [],
    selectedPriceRanges: [],
    minRating: 0,
    sortBy: 'recommended',
    freeShippingThreshold: 3000
  };

  // -------------------------------------------------------------
  // DOM Elements
  // -------------------------------------------------------------
  const elements = {
    catalogueGrid: document.getElementById('catalogueGrid') || document.getElementById('clothingGrid'),
    resultsCountText: document.getElementById('resultsCountText'),
    searchInput: document.getElementById('catalogueSearchInput'),
    searchClearBtn: document.getElementById('catalogueSearchClearBtn'),
    headerSearchInput: document.getElementById('searchInput'),
    headerSearchForm: document.getElementById('searchForm'),
    sortSelect: document.getElementById('catalogueSortSelect'),
    clearFiltersBtn: document.getElementById('clearFiltersBtn'),
    activeChipsContainer: document.getElementById('activeChipsContainer'),
    subcategoryFiltersList: document.getElementById('subcategoryFiltersList'),
    priceFiltersList: document.getElementById('priceFiltersList'),
    filtersSidebar: document.getElementById('filtersSidebar'),
    filtersBackdrop: document.getElementById('filtersBackdrop'),
    mobileFiltersTriggerBtn: document.getElementById('mobileFiltersTriggerBtn'),
    closeFiltersBtn: document.getElementById('closeFiltersBtn'),
    applyFiltersBtn: document.getElementById('applyFiltersBtn'),
    cartBtn: document.getElementById('cartBtn'),
    cartBadge: document.getElementById('cartBadge'),
    cartDrawer: document.getElementById('cartDrawer'),
    cartBackdrop: document.getElementById('cartBackdrop'),
    cartCloseBtn: document.getElementById('cartCloseBtn'),
    cartItemsList: document.getElementById('cartItemsList'),
    cartSubtotal: document.getElementById('cartSubtotal'),
    cartTotal: document.getElementById('cartTotal'),
    cartTax: document.getElementById('cartTax'),
    freeShippingMeter: document.getElementById('freeShippingMeter'),
    wishlistBtn: document.getElementById('wishlistBtn'),
    wishlistBadge: document.getElementById('wishlistBadge'),
    mobileMenuBtn: document.getElementById('mobileMenuBtn'),
    mobileDrawer: document.getElementById('mobileDrawer'),
    mobileDrawerBackdrop: document.getElementById('mobileDrawerBackdrop'),
    mobileDrawerCloseBtn: document.getElementById('mobileDrawerCloseBtn'),
    quickViewModal: document.getElementById('quickViewModal'),
    quickViewContent: document.getElementById('quickViewContent'),
    quickViewCloseBtn: document.getElementById('quickViewCloseBtn'),
    toastContainer: document.getElementById('toastContainer'),
    clearCartBtn: document.getElementById('clearCartBtn')
  };

  // -------------------------------------------------------------
  // Currency Formatter
  // -------------------------------------------------------------
  function formatINR(amount) {
    return '₹' + Number(amount).toLocaleString('en-IN');
  }

  // -------------------------------------------------------------
  // Storage Persistence (Shared with Storefront)
  // -------------------------------------------------------------
  function loadPersistedState() {
    try {
      const savedCart = localStorage.getItem('techmart_cart');
      if (savedCart) state.cart = JSON.parse(savedCart);

      const savedWishlist = localStorage.getItem('techmart_wishlist');
      if (savedWishlist) state.wishlist = JSON.parse(savedWishlist);
    } catch (e) {
      console.warn('LocalStorage load error:', e);
    }
  }

  function saveCart() {
    try {
      localStorage.setItem('techmart_cart', JSON.stringify(state.cart));
    } catch (e) {
      console.warn('LocalStorage save cart error:', e);
    }
  }

  function saveWishlist() {
    try {
      localStorage.setItem('techmart_wishlist', JSON.stringify(state.wishlist));
    } catch (e) {
      console.warn('LocalStorage save wishlist error:', e);
    }
  }

  // -------------------------------------------------------------
  // Data Loading & API Fallback
  // -------------------------------------------------------------
  async function loadInitialData() {
    let rawList = [];

    // 1. Try backend API
    try {
      const res = await fetch('/api/products');
      if (res.ok) {
        rawList = await res.json();
      } else {
        throw new Error('API route not available');
      }
    } catch (e) {
      // 2. Try local products.json
      try {
        const localRes = await fetch('data/products.json');
        if (localRes.ok) {
          rawList = await localRes.json();
        } else {
          throw new Error('Local JSON fallback');
        }
      } catch (innerErr) {
        // 3. Fallback to data.js window object
        rawList = window.SAMPLE_PRODUCTS || [];
      }
    }

    state.allProducts = rawList;

    // Filter to category
    const catLower = pageCategory.toLowerCase();
    state.categoryProducts = rawList.filter(p => {
      const pCat = (p.category || '').toLowerCase();
      if ((catLower.includes('beauty') || catLower.includes('personal')) && (pCat.includes('beauty') || pCat.includes('personal'))) {
        return true;
      }
      return pCat === catLower;
    });

    buildSubcategoryFilters();
    applyFiltersAndSort();
    updateCartUI();
    updateWishlistUI();
  }

  // -------------------------------------------------------------
  // Dynamic Subcategory Filter Builder
  // -------------------------------------------------------------
  function buildSubcategoryFilters() {
    if (!elements.subcategoryFiltersList) return;

    // Discover unique subcategories
    const subcats = [...new Set(state.categoryProducts.map(p => p.subcategory).filter(Boolean))].sort();

    elements.subcategoryFiltersList.innerHTML = subcats.map(sub => {
      const count = state.categoryProducts.filter(p => p.subcategory === sub).length;
      return `
        <li>
          <label class="filter-checkbox-label">
            <span class="filter-control-left">
              <input type="checkbox" value="${sub}" data-subcat-filter class="filter-input" />
              <span>${sub}</span>
            </span>
            <span class="filter-count-badge">${count}</span>
          </label>
        </li>
      `;
    }).join('');

    // Attach listeners
    elements.subcategoryFiltersList.querySelectorAll('[data-subcat-filter]').forEach(cb => {
      cb.addEventListener('change', () => {
        const val = cb.value;
        if (cb.checked) {
          if (!state.selectedSubcategories.includes(val)) state.selectedSubcategories.push(val);
        } else {
          state.selectedSubcategories = state.selectedSubcategories.filter(s => s !== val);
        }
        applyFiltersAndSort();
      });
    });
  }

  function updateSubcategoryCounts() {
    if (!elements.subcategoryFiltersList) return;
    elements.subcategoryFiltersList.querySelectorAll('[data-subcat-filter]').forEach(cb => {
      const sub = cb.value;
      const count = state.categoryProducts.filter(p => p.subcategory === sub).length;
      const badge = cb.closest('.filter-checkbox-label')?.querySelector('.filter-count-badge');
      if (badge) badge.textContent = count;
    });
  }

  // -------------------------------------------------------------
  // Multi-Filter & Sort Engine
  // -------------------------------------------------------------
  function applyFiltersAndSort() {
    let list = [...state.categoryProducts];

    // 1. Keyword Search (matches name, subcategory, description)
    if (state.searchQuery.trim() !== '') {
      const q = state.searchQuery.toLowerCase().trim();
      list = list.filter(item =>
        item.name.toLowerCase().includes(q) ||
        (item.subcategory && item.subcategory.toLowerCase().includes(q)) ||
        (item.description && item.description.toLowerCase().includes(q))
      );
    }

    // 2. Subcategory / Product Type
    if (state.selectedSubcategories.length > 0) {
      list = list.filter(item => state.selectedSubcategories.includes(item.subcategory));
    }

    // 3. Price Range Filter
    if (state.selectedPriceRanges.length > 0) {
      list = list.filter(item => {
        return state.selectedPriceRanges.some(range => {
          if (range === 'under-3000') return item.price < 3000;
          if (range === '3000-7999') return item.price >= 3000 && item.price <= 7999;
          if (range === '8000-19999') return item.price >= 8000 && item.price <= 19999;
          if (range === '20000-plus') return item.price >= 20000;
          return true;
        });
      });
    }

    // 4. Minimum Rating Filter
    if (state.minRating > 0) {
      list = list.filter(item => item.rating >= state.minRating);
    }

    // 5. Sorting
    if (state.sortBy === 'price-low') {
      list.sort((a, b) => a.price - b.price);
    } else if (state.sortBy === 'price-high') {
      list.sort((a, b) => b.price - a.price);
    } else if (state.sortBy === 'name-az') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else if (state.sortBy === 'rating') {
      list.sort((a, b) => b.rating - a.rating);
    }

    state.filteredProducts = list;
    renderProducts();
    renderActiveFilterChips();
    updateResultsCount();
  }

  // -------------------------------------------------------------
  // Render Product Cards
  // -------------------------------------------------------------
  function renderProducts() {
    if (!elements.catalogueGrid) return;

    if (state.filteredProducts.length === 0) {
      elements.catalogueGrid.innerHTML = `
        <div class="catalogue-empty-state" style="grid-column: 1 / -1;">
          <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            <line x1="8" y1="11" x2="14" y2="11"></line>
          </svg>
          <h3 class="empty-state-title">No Matching Products Found</h3>
          <p class="empty-state-desc">
            We couldn't find any items matching your active filter and search criteria. Try adjusting or clearing your filters.
          </p>
          <button type="button" class="btn btn-primary btn-sm" id="emptyStateResetBtn">
            Clear All Filters
          </button>
        </div>
      `;

      document.getElementById('emptyStateResetBtn')?.addEventListener('click', resetAllFilters);
      return;
    }

    elements.catalogueGrid.innerHTML = state.filteredProducts.map(product => {
      const isWishlisted = state.wishlist.includes(product.id);
      const badgeHtml = product.badge
        ? `<span class="product-badge ${product.badge === 'SALE' ? 'sale' : ''}">${product.badge}</span>`
        : '';
      const originalPriceHtml = product.originalPrice
        ? `<span class="original-price">${formatINR(product.originalPrice)}</span>`
        : '';
      const discountHtml = product.discount
        ? `<span class="discount-tag">${product.discount}</span>`
        : '';

      return `
        <article class="product-card" data-product-id="${product.id}">
          <div class="product-media-box">
            ${badgeHtml}
            <button 
              type="button" 
              class="wishlist-btn ${isWishlisted ? 'active' : ''}" 
              data-wishlist-id="${product.id}" 
              aria-label="${isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}"
              title="${isWishlisted ? 'In Wishlist' : 'Add to Wishlist'}"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="${isWishlisted ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
              </svg>
            </button>
            <img 
              src="${product.image}" 
              alt="${product.name}" 
              class="product-image" 
              loading="lazy"
              onerror="this.parentElement.innerHTML='<div class=\\'image-placeholder\\'><span>${product.name}</span></div>'"
            />
            <button type="button" class="quick-view-overlay-btn" data-quickview-id="${product.id}">
              Quick View
            </button>
          </div>

          <div class="product-details">
            <span class="product-category-tag">${product.subcategory || product.category}</span>
            <h3 class="product-title" title="${product.name}">${product.name}</h3>

            <div class="product-rating">
              <span class="stars-row">★</span>
              <span class="rating-score">${(product.rating || 4.5).toFixed(1)}</span>
              <span class="review-count">(${product.reviewsCount || 42})</span>
            </div>

            <div class="product-pricing">
              <span class="current-price">${formatINR(product.price)}</span>
              ${originalPriceHtml}
              ${discountHtml}
            </div>

            <div class="product-actions">
              <button type="button" class="add-to-cart-btn" data-add-cart="${product.id}">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
                  <line x1="3" y1="6" x2="21" y2="6"></line>
                  <path d="M16 10a4 4 0 0 1-8 0"></path>
                </svg>
                <span>Add to Cart</span>
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    attachCardEventListeners();
  }

  // -------------------------------------------------------------
  // Card Event Listeners
  // -------------------------------------------------------------
  function attachCardEventListeners() {
    // Add to Cart
    elements.catalogueGrid.querySelectorAll('[data-add-cart]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-add-cart');
        addToCart(id);

        btn.classList.add('added');
        btn.innerHTML = `
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
          <span>Added</span>
        `;
        setTimeout(() => {
          btn.classList.remove('added');
          btn.innerHTML = `
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <path d="M16 10a4 4 0 0 1-8 0"></path>
            </svg>
            <span>Add to Cart</span>
          `;
        }, 1200);
      });
    });

    // Wishlist Toggle
    elements.catalogueGrid.querySelectorAll('[data-wishlist-id]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-wishlist-id');
        toggleWishlist(id);
      });
    });

    // Quick View
    elements.catalogueGrid.querySelectorAll('[data-quickview-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-quickview-id');
        openQuickView(id);
      });
    });
  }

  function updateResultsCount() {
    if (!elements.resultsCountText) return;
    elements.resultsCountText.textContent = `Showing ${state.filteredProducts.length} of ${state.categoryProducts.length} products`;
  }

  // -------------------------------------------------------------
  // Active Filter Chips
  // -------------------------------------------------------------
  function renderActiveFilterChips() {
    if (!elements.activeChipsContainer) return;

    const chips = [];

    // Search chip
    if (state.searchQuery.trim() !== '') {
      chips.push({
        label: `Search: "${state.searchQuery}"`,
        onRemove: () => {
          state.searchQuery = '';
          if (elements.searchInput) elements.searchInput.value = '';
          if (elements.headerSearchInput) elements.headerSearchInput.value = '';
          if (elements.searchClearBtn) elements.searchClearBtn.style.display = 'none';
          applyFiltersAndSort();
        }
      });
    }

    // Subcategory chips
    state.selectedSubcategories.forEach(sub => {
      chips.push({
        label: sub,
        onRemove: () => {
          state.selectedSubcategories = state.selectedSubcategories.filter(s => s !== sub);
          syncFilterInputs();
          applyFiltersAndSort();
        }
      });
    });

    // Price range chips
    state.selectedPriceRanges.forEach(p => {
      const labels = {
        'under-3000': 'Under ₹3,000',
        '3000-7999': '₹3,000–₹7,999',
        '8000-19999': '₹8,000–₹19,999',
        '20000-plus': '₹20,000+'
      };
      chips.push({
        label: labels[p] || p,
        onRemove: () => {
          state.selectedPriceRanges = state.selectedPriceRanges.filter(x => x !== p);
          syncFilterInputs();
          applyFiltersAndSort();
        }
      });
    });

    // Rating chip
    if (state.minRating > 0) {
      chips.push({
        label: `${state.minRating}★ and above`,
        onRemove: () => {
          state.minRating = 0;
          syncFilterInputs();
          applyFiltersAndSort();
        }
      });
    }

    if (chips.length === 0) {
      elements.activeChipsContainer.innerHTML = '';
      return;
    }

    elements.activeChipsContainer.innerHTML = `
      <div class="active-chips-bar" style="margin-bottom: 20px; display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
        <span style="font-size: 0.75rem; text-transform: uppercase; color: var(--text-muted); font-weight: 600; margin-right: 4px;">Active:</span>
        ${chips.map((chip, idx) => `
          <span class="active-filter-chip">
            <span>${chip.label}</span>
            <button type="button" class="active-chip-remove" data-chip-idx="${idx}" aria-label="Remove filter ${chip.label}">✕</button>
          </span>
        `).join('')}
        <button type="button" class="clear-all-chips-btn" id="chipsClearAllBtn" style="background: none; border: none; font-size: 0.75rem; color: var(--text-muted); text-decoration: underline; cursor: pointer; padding: 4px 8px;">
          Clear All
        </button>
      </div>
    `;

    elements.activeChipsContainer.querySelectorAll('[data-chip-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-chip-idx'));
        if (chips[idx]) chips[idx].onRemove();
      });
    });

    document.getElementById('chipsClearAllBtn')?.addEventListener('click', resetAllFilters);
  }

  function syncFilterInputs() {
    // Sync subcategory checkboxes
    document.querySelectorAll('[data-subcat-filter]').forEach(cb => {
      cb.checked = state.selectedSubcategories.includes(cb.value);
    });
    // Sync price checkboxes
    document.querySelectorAll('[data-price-filter]').forEach(cb => {
      cb.checked = state.selectedPriceRanges.includes(cb.value);
    });
    // Sync rating radios
    document.querySelectorAll('[data-rating-filter]').forEach(rb => {
      rb.checked = Number(rb.value) === state.minRating;
    });
  }

  function resetAllFilters() {
    state.searchQuery = '';
    state.selectedSubcategories = [];
    state.selectedPriceRanges = [];
    state.minRating = 0;
    state.sortBy = 'recommended';

    if (elements.searchInput) elements.searchInput.value = '';
    if (elements.headerSearchInput) elements.headerSearchInput.value = '';
    if (elements.searchClearBtn) elements.searchClearBtn.style.display = 'none';
    if (elements.sortSelect) elements.sortSelect.value = 'recommended';

    syncFilterInputs();
    applyFiltersAndSort();
    showToast('All filters have been reset.');
  }

  // -------------------------------------------------------------
  // Cart Actions
  // -------------------------------------------------------------
  function addToCart(productId, qty = 1) {
    const existing = state.cart.find(i => i.id === productId);
    if (existing) {
      existing.quantity += qty;
    } else {
      state.cart.push({ id: productId, quantity: qty });
    }

    saveCart();
    updateCartUI();

    const product = state.allProducts.find(p => p.id === productId);
    showToast(`Added "${product ? product.name : 'Item'}" to your shopping bag.`);

    if (elements.cartBadge) {
      elements.cartBadge.classList.add('pop');
      setTimeout(() => elements.cartBadge.classList.remove('pop'), 250);
    }
  }

  function updateCartQuantity(productId, newQty) {
    if (newQty <= 0) {
      removeFromCart(productId);
      return;
    }
    const item = state.cart.find(i => i.id === productId);
    if (item) {
      item.quantity = newQty;
      saveCart();
      updateCartUI();
    }
  }

  function removeFromCart(productId) {
    state.cart = state.cart.filter(i => i.id !== productId);
    saveCart();
    updateCartUI();
    showToast('Item removed from bag.');
  }

  function clearCart() {
    state.cart = [];
    saveCart();
    updateCartUI();
    showToast('Shopping bag cleared.');
  }

  function updateCartUI() {
    const totalCount = state.cart.reduce((sum, item) => sum + item.quantity, 0);

    // Navbar badge
    if (elements.cartBadge) {
      elements.cartBadge.textContent = totalCount;
      elements.cartBadge.style.display = totalCount > 0 ? 'flex' : 'none';
    }

    if (!elements.cartItemsList) return;

    if (state.cart.length === 0) {
      elements.cartItemsList.innerHTML = `
        <div class="cart-empty-state">
          <svg class="cart-empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <path d="M16 10a4 4 0 0 1-8 0"></path>
          </svg>
          <h4 style="font-family: var(--font-serif); font-size: 1.15rem; color: var(--text-main);">Your bag is empty</h4>
          <p style="font-size: 0.8rem; color: var(--text-muted);">Explore our curated collection to add products.</p>
        </div>
      `;

      if (elements.cartSubtotal) elements.cartSubtotal.textContent = formatINR(0);
      if (elements.cartTax) elements.cartTax.textContent = formatINR(0);
      if (elements.cartTotal) elements.cartTotal.textContent = formatINR(0);
      if (elements.freeShippingMeter) {
        elements.freeShippingMeter.innerHTML = `
          <span>Add ${formatINR(state.freeShippingThreshold)} for <strong>FREE Delivery</strong></span>
          <div class="meter-bar"><div class="meter-fill" style="width: 0%"></div></div>
        `;
      }
      return;
    }

    let subtotal = 0;
    elements.cartItemsList.innerHTML = state.cart.map(item => {
      const product = state.allProducts.find(p => p.id === item.id);
      if (!product) return '';
      const itemSubtotal = product.price * item.quantity;
      subtotal += itemSubtotal;

      return `
        <div class="cart-item-card" data-cart-item="${item.id}">
          <img src="${product.image}" alt="${product.name}" class="cart-item-thumb" />
          <div class="cart-item-info">
            <div>
              <div class="cart-item-name">${product.name}</div>
              <div class="cart-item-price">${formatINR(product.price)}</div>
            </div>
            <div class="cart-item-controls">
              <div class="qty-stepper">
                <button type="button" class="qty-btn" data-qty-dec="${item.id}" aria-label="Decrease quantity">−</button>
                <span class="qty-value">${item.quantity}</span>
                <button type="button" class="qty-btn" data-qty-inc="${item.id}" aria-label="Increase quantity">+</button>
              </div>
              <button type="button" class="cart-item-remove-btn" data-cart-remove="${item.id}">
                Remove
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    const tax = Math.round(subtotal * 0.18);
    const total = subtotal;

    if (elements.cartSubtotal) elements.cartSubtotal.textContent = formatINR(subtotal);
    if (elements.cartTax) elements.cartTax.textContent = `Included (${formatINR(tax)})`;
    if (elements.cartTotal) elements.cartTotal.textContent = formatINR(total);

    // Free delivery meter
    if (elements.freeShippingMeter) {
      const remaining = state.freeShippingThreshold - subtotal;
      const progressPercent = Math.min(100, Math.round((subtotal / state.freeShippingThreshold) * 100));

      if (remaining <= 0) {
        elements.freeShippingMeter.innerHTML = `
          <span><strong>Congratulations!</strong> You unlocked FREE Delivery</span>
          <div class="meter-bar"><div class="meter-fill" style="width: 100%; background-color: var(--color-success, #16a34a);"></div></div>
        `;
      } else {
        elements.freeShippingMeter.innerHTML = `
          <span>Add ${formatINR(remaining)} for <strong>FREE Delivery</strong></span>
          <div class="meter-bar"><div class="meter-fill" style="width: ${progressPercent}%"></div></div>
        `;
      }
    }

    // Attach cart item events
    elements.cartItemsList.querySelectorAll('[data-qty-dec]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-qty-dec');
        const item = state.cart.find(i => i.id === id);
        if (item) updateCartQuantity(id, item.quantity - 1);
      });
    });

    elements.cartItemsList.querySelectorAll('[data-qty-inc]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-qty-inc');
        const item = state.cart.find(i => i.id === id);
        if (item) updateCartQuantity(id, item.quantity + 1);
      });
    });

    elements.cartItemsList.querySelectorAll('[data-cart-remove]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-cart-remove');
        removeFromCart(id);
      });
    });
  }

  function openCartDrawer() {
    elements.cartDrawer?.classList.add('is-open');
    elements.cartBackdrop?.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function closeCartDrawer() {
    elements.cartDrawer?.classList.remove('is-open');
    elements.cartBackdrop?.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  // -------------------------------------------------------------
  // Wishlist Actions
  // -------------------------------------------------------------
  function toggleWishlist(productId) {
    const idx = state.wishlist.indexOf(productId);
    const product = state.allProducts.find(p => p.id === productId);

    if (idx > -1) {
      state.wishlist.splice(idx, 1);
      showToast(`Removed "${product ? product.name : 'Item'}" from your wishlist.`);
    } else {
      state.wishlist.push(productId);
      showToast(`Saved "${product ? product.name : 'Item'}" to your wishlist.`);
    }

    saveWishlist();
    updateWishlistUI();
    renderProducts();

    if (elements.wishlistBadge) {
      elements.wishlistBadge.classList.add('pop');
      setTimeout(() => elements.wishlistBadge.classList.remove('pop'), 250);
    }
  }

  function updateWishlistUI() {
    if (elements.wishlistBadge) {
      const count = state.wishlist.length;
      elements.wishlistBadge.textContent = count;
      elements.wishlistBadge.style.display = count > 0 ? 'flex' : 'none';
    }
  }

  // -------------------------------------------------------------
  // Quick View Modal
  // -------------------------------------------------------------
  function openQuickView(productId) {
    const product = state.allProducts.find(p => p.id === productId);
    if (!product || !elements.quickViewContent) return;

    const isWishlisted = state.wishlist.includes(product.id);
    const originalPriceHtml = product.originalPrice
      ? `<span class="original-price">${formatINR(product.originalPrice)}</span>`
      : '';
    const discountHtml = product.discount
      ? `<span class="discount-tag">${product.discount}</span>`
      : '';

    elements.quickViewContent.innerHTML = `
      <div class="quick-view-grid">
        <div class="quick-view-media">
          <img src="${product.image}" alt="${product.name}" class="quick-view-img" />
        </div>
        <div class="quick-view-details">
          <span class="product-category-tag">${product.subcategory || product.category}</span>
          <h2 class="quick-view-title" id="quickViewTitle">${product.name}</h2>

          <div class="product-rating" style="margin-bottom: 12px;">
            <span class="stars-row">★</span>
            <span class="rating-score">${(product.rating || 4.5).toFixed(1)}</span>
            <span class="review-count">(${product.reviewsCount || 42} verified customer reviews)</span>
          </div>

          <div class="product-pricing" style="margin-bottom: 16px;">
            <span class="current-price" style="font-size: 1.4rem;">${formatINR(product.price)}</span>
            ${originalPriceHtml}
            ${discountHtml}
          </div>

          <p class="quick-view-desc">${product.description || 'Engineered with uncompromising precision, premium materials, and minimalist aesthetics.'}</p>

          <div class="quick-view-actions">
            <button type="button" class="btn btn-primary" id="modalAddToCartBtn" style="flex: 1;">
              Add to Shopping Bag
            </button>
            <button type="button" class="btn btn-secondary btn-icon" id="modalWishlistBtn" title="Wishlist">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="${isWishlisted ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
              </svg>
            </button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('modalAddToCartBtn')?.addEventListener('click', () => {
      addToCart(product.id, 1);
      closeQuickView();
      openCartDrawer();
    });

    document.getElementById('modalWishlistBtn')?.addEventListener('click', () => {
      toggleWishlist(product.id);
      closeQuickView();
    });

    elements.quickViewModal?.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function closeQuickView() {
    elements.quickViewModal?.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  // -------------------------------------------------------------
  // Toast System
  // -------------------------------------------------------------
  function showToast(message) {
    if (!elements.toastContainer) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `
      <svg class="toast-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="20 6 9 17 4 12"></polyline>
      </svg>
      <span>${message}</span>
    `;
    elements.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.25s ease';
      setTimeout(() => toast.remove(), 250);
    }, 2800);
  }

  // -------------------------------------------------------------
  // Setup Event Listeners
  // -------------------------------------------------------------
  function setupEventListeners() {
    // 1. Search (Both Toolbar and Header Search Input)
    elements.searchInput?.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      if (elements.headerSearchInput) elements.headerSearchInput.value = e.target.value;
      if (elements.searchClearBtn) {
        elements.searchClearBtn.style.display = state.searchQuery.length > 0 ? 'flex' : 'none';
      }
      applyFiltersAndSort();
    });

    elements.headerSearchInput?.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      if (elements.searchInput) elements.searchInput.value = e.target.value;
      if (elements.searchClearBtn) {
        elements.searchClearBtn.style.display = state.searchQuery.length > 0 ? 'flex' : 'none';
      }
      applyFiltersAndSort();
    });

    elements.headerSearchForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      applyFiltersAndSort();
    });

    elements.searchClearBtn?.addEventListener('click', () => {
      state.searchQuery = '';
      if (elements.searchInput) elements.searchInput.value = '';
      if (elements.headerSearchInput) elements.headerSearchInput.value = '';
      elements.searchClearBtn.style.display = 'none';
      applyFiltersAndSort();
    });

    // 2. Sort Select
    elements.sortSelect?.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      applyFiltersAndSort();
    });

    // 3. Price Filter Checkboxes
    document.querySelectorAll('[data-price-filter]').forEach(cb => {
      cb.addEventListener('change', () => {
        const val = cb.value;
        if (cb.checked) {
          if (!state.selectedPriceRanges.includes(val)) state.selectedPriceRanges.push(val);
        } else {
          state.selectedPriceRanges = state.selectedPriceRanges.filter(p => p !== val);
        }
        applyFiltersAndSort();
      });
    });

    // 4. Rating Radios
    document.querySelectorAll('[data-rating-filter]').forEach(rb => {
      rb.addEventListener('change', () => {
        if (rb.checked) {
          state.minRating = Number(rb.value);
          applyFiltersAndSort();
        }
      });
    });

    // 5. Clear Filters
    elements.clearFiltersBtn?.addEventListener('click', resetAllFilters);

    // 6. Mobile Filters Drawer
    elements.mobileFiltersTriggerBtn?.addEventListener('click', () => {
      elements.filtersSidebar?.classList.add('is-open');
      elements.filtersBackdrop?.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    });

    function closeFilterDrawer() {
      elements.filtersSidebar?.classList.remove('is-open');
      elements.filtersBackdrop?.classList.remove('is-open');
      document.body.style.overflow = '';
    }

    elements.closeFiltersBtn?.addEventListener('click', closeFilterDrawer);
    elements.filtersBackdrop?.addEventListener('click', closeFilterDrawer);
    elements.applyFiltersBtn?.addEventListener('click', closeFilterDrawer);

    // 7. Cart Drawer
    elements.cartBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      openCartDrawer();
    });
    elements.cartCloseBtn?.addEventListener('click', closeCartDrawer);
    elements.cartBackdrop?.addEventListener('click', closeCartDrawer);
    elements.clearCartBtn?.addEventListener('click', clearCart);

    // 8. Wishlist Navbar Button
    elements.wishlistBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      if (state.wishlist.length === 0) {
        showToast('Your wishlist is empty. Tap the heart on any item to save it.');
      } else {
        state.filteredProducts = state.categoryProducts.filter(p => state.wishlist.includes(p.id));
        renderProducts();
        updateResultsCount();
        showToast(`Showing ${state.filteredProducts.length} saved ${pageCategoryTitle} items.`);
      }
    });

    // 9. Quick View Close
    elements.quickViewCloseBtn?.addEventListener('click', closeQuickView);
    elements.quickViewModal?.addEventListener('click', (e) => {
      if (e.target === elements.quickViewModal) closeQuickView();
    });

    // 10. Mobile Menu Drawer
    elements.mobileMenuBtn?.addEventListener('click', () => {
      elements.mobileDrawer?.classList.add('is-open');
      elements.mobileDrawerBackdrop?.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    });

    function closeMobileDrawer() {
      elements.mobileDrawer?.classList.remove('is-open');
      elements.mobileDrawerBackdrop?.classList.remove('is-open');
      document.body.style.overflow = '';
    }

    elements.mobileDrawerCloseBtn?.addEventListener('click', closeMobileDrawer);
    elements.mobileDrawerBackdrop?.addEventListener('click', closeMobileDrawer);

    // Keyboard ESC
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeCartDrawer();
        closeQuickView();
        closeMobileDrawer();
        closeFilterDrawer();
      }
    });

    // Prevent default jump for footer links
    document.querySelectorAll('.footer-link, .legal-link').forEach(link => {
      if (link.getAttribute('href') === '#') {
        link.addEventListener('click', (e) => e.preventDefault());
      }
    });
  }

  // -------------------------------------------------------------
  // Initialization
  // -------------------------------------------------------------
  function init() {
    loadPersistedState();
    setupEventListeners();
    loadInitialData();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
