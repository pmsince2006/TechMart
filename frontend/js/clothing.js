/**
 * TechMart — Clothing Catalogue Controller
 * Multi-criteria filter engine, search, sort, and synchronized cart/wishlist
 */

(function () {
  'use strict';

  // -------------------------------------------------------------
  // Catalogue State
  // -------------------------------------------------------------
  const state = {
    products: [],
    filteredProducts: [],
    cart: [],
    wishlist: [],
    searchQuery: '',
    selectedDepartments: [],
    selectedTypes: [],
    selectedPriceRanges: [],
    selectedSizes: [],
    minRating: 0,
    sortBy: 'recommended',
    freeShippingThreshold: 3000
  };

  // -------------------------------------------------------------
  // DOM Elements
  // -------------------------------------------------------------
  const elements = {
    clothingGrid: document.getElementById('clothingGrid'),
    resultsCountText: document.getElementById('resultsCountText'),
    searchInput: document.getElementById('catalogueSearchInput'),
    searchClearBtn: document.getElementById('catalogueSearchClearBtn'),
    sortSelect: document.getElementById('catalogueSortSelect'),
    clearFiltersBtn: document.getElementById('clearFiltersBtn'),
    activeChipsContainer: document.getElementById('activeChipsContainer'),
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
  // Storage Persistence (Shared with Landing Page)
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
    try {
      const res = await fetch('/api/clothing');
      if (res.ok) {
        state.products = await res.json();
      } else {
        throw new Error('API route not available, falling back');
      }
    } catch (e) {
      try {
        const localRes = await fetch('data/clothing.json');
        if (localRes.ok) {
          state.products = await localRes.json();
        } else {
          throw new Error('Local JSON fallback');
        }
      } catch (innerErr) {
        state.products = window.CLOTHING_PRODUCTS || [];
      }
    }

    applyFiltersAndSort();
    updateCartUI();
    updateWishlistUI();
    updateFilterCounts();
  }

  // -------------------------------------------------------------
  // Multi-Filter & Sort Pipeline
  // -------------------------------------------------------------
  function applyFiltersAndSort() {
    let list = [...state.products];

    // 1. Search Query Filter
    if (state.searchQuery.trim() !== '') {
      const q = state.searchQuery.toLowerCase().trim();
      list = list.filter(item =>
        item.name.toLowerCase().includes(q) ||
        item.department.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q) ||
        (item.description && item.description.toLowerCase().includes(q))
      );
    }

    // 2. Department Filter
    if (state.selectedDepartments.length > 0) {
      list = list.filter(item => state.selectedDepartments.includes(item.department));
    }

    // 3. Clothing Type Filter
    if (state.selectedTypes.length > 0) {
      list = list.filter(item => state.selectedTypes.includes(item.type));
    }

    // 4. Price Range Filter
    if (state.selectedPriceRanges.length > 0) {
      list = list.filter(item => {
        return state.selectedPriceRanges.some(range => {
          if (range === 'under-500') return item.price < 500;
          if (range === '500-999') return item.price >= 500 && item.price <= 999;
          if (range === '1000-1999') return item.price >= 1000 && item.price <= 1999;
          if (range === '2000-plus') return item.price >= 2000;
          return true;
        });
      });
    }

    // 5. Size Filter (item must have at least one of the selected sizes)
    if (state.selectedSizes.length > 0) {
      list = list.filter(item => {
        if (!item.sizes || !Array.isArray(item.sizes)) return false;
        return state.selectedSizes.some(s => item.sizes.includes(s));
      });
    }

    // 6. Minimum Rating Filter
    if (state.minRating > 0) {
      list = list.filter(item => item.rating >= state.minRating);
    }

    // 7. Sorting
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
    if (!elements.clothingGrid) return;

    if (state.filteredProducts.length === 0) {
      elements.clothingGrid.innerHTML = `
        <div class="catalogue-empty-state">
          <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            <line x1="8" y1="11" x2="14" y2="11"></line>
          </svg>
          <h3 class="empty-state-title">No Matching Styles Found</h3>
          <p class="empty-state-desc">
            We couldn't find any clothing items matching your current filters and search criteria. Try clearing selected filters.
          </p>
          <button type="button" class="btn btn-primary btn-sm" id="emptyStateResetBtn">
            Clear All Filters
          </button>
        </div>
      `;

      document.getElementById('emptyStateResetBtn')?.addEventListener('click', resetAllFilters);
      return;
    }

    elements.clothingGrid.innerHTML = state.filteredProducts.map(product => {
      const isWishlisted = state.wishlist.includes(product.id);
      const badgeHtml = product.badge
        ? `<span class="product-badge">${product.badge}</span>`
        : '';
      const originalPriceHtml = product.originalPrice
        ? `<span class="original-price">${formatINR(product.originalPrice)}</span>`
        : '';
      const discountHtml = product.discount
        ? `<span class="discount-tag">${product.discount}</span>`
        : '';

      const sizesHtml = product.sizes && product.sizes.length > 0
        ? `<div class="card-sizes-row">
            ${product.sizes.map(s => `<span class="card-size-tag">${s}</span>`).join('')}
           </div>`
        : '';

      return `
        <article class="product-card" data-clothing-id="${product.id}">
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
            <span class="product-category-tag">${product.department} • ${product.type}</span>
            <h3 class="product-title" title="${product.name}">${product.name}</h3>

            <div class="product-rating">
              <span class="stars-row">★</span>
              <span class="rating-score">${product.rating.toFixed(1)}</span>
              <span class="review-count">(${product.reviewsCount})</span>
            </div>

            ${sizesHtml}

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
    elements.clothingGrid.querySelectorAll('[data-add-cart]').forEach(btn => {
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
    elements.clothingGrid.querySelectorAll('[data-wishlist-id]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-wishlist-id');
        toggleWishlist(id);
      });
    });

    // Quick View
    elements.clothingGrid.querySelectorAll('[data-quickview-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-quickview-id');
        openQuickView(id);
      });
    });
  }

  // -------------------------------------------------------------
  // Filter Count Indicators
  // -------------------------------------------------------------
  function updateFilterCounts() {
    // Department counts
    document.querySelectorAll('[data-dept-filter]').forEach(input => {
      const dept = input.value;
      const count = state.products.filter(p => p.department === dept).length;
      const badge = input.closest('.filter-checkbox-label')?.querySelector('.filter-count-badge');
      if (badge) badge.textContent = count;
    });

    // Type counts
    document.querySelectorAll('[data-type-filter]').forEach(input => {
      const type = input.value;
      const count = state.products.filter(p => p.type === type).length;
      const badge = input.closest('.filter-checkbox-label')?.querySelector('.filter-count-badge');
      if (badge) badge.textContent = count;
    });
  }

  function updateResultsCount() {
    if (!elements.resultsCountText) return;
    elements.resultsCountText.textContent = `Showing ${state.filteredProducts.length} of ${state.products.length} products`;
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
          if (elements.searchClearBtn) elements.searchClearBtn.style.display = 'none';
          applyFiltersAndSort();
        }
      });
    }

    // Department chips
    state.selectedDepartments.forEach(dept => {
      chips.push({
        label: `Dept: ${dept}`,
        onRemove: () => {
          state.selectedDepartments = state.selectedDepartments.filter(d => d !== dept);
          syncFilterInputs();
          applyFiltersAndSort();
        }
      });
    });

    // Type chips
    state.selectedTypes.forEach(t => {
      chips.push({
        label: `Type: ${t}`,
        onRemove: () => {
          state.selectedTypes = state.selectedTypes.filter(x => x !== t);
          syncFilterInputs();
          applyFiltersAndSort();
        }
      });
    });

    // Price range chips
    state.selectedPriceRanges.forEach(p => {
      const labels = {
        'under-500': 'Under ₹500',
        '500-999': '₹500–₹999',
        '1000-1999': '₹1,000–₹1,999',
        '2000-plus': '₹2,000+'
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

    // Size chips
    state.selectedSizes.forEach(s => {
      chips.push({
        label: `Size: ${s}`,
        onRemove: () => {
          state.selectedSizes = state.selectedSizes.filter(x => x !== s);
          syncFilterInputs();
          applyFiltersAndSort();
        }
      });
    });

    // Rating chip
    if (state.minRating > 0) {
      chips.push({
        label: `Rating: ${state.minRating}★+`,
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
      <div class="active-filters-chips-bar">
        <span style="font-size: 0.72rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600;">Active Filters:</span>
        ${chips.map((c, i) => `
          <span class="active-chip">
            <span>${c.label}</span>
            <button type="button" class="active-chip-remove" data-chip-index="${i}" aria-label="Remove filter">✕</button>
          </span>
        `).join('')}
        <button type="button" class="clear-filters-btn" id="chipsClearAllBtn">Clear All</button>
      </div>
    `;

    elements.activeChipsContainer.querySelectorAll('[data-chip-index]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-chip-index'));
        if (chips[idx]) chips[idx].onRemove();
      });
    });

    document.getElementById('chipsClearAllBtn')?.addEventListener('click', resetAllFilters);
  }

  function syncFilterInputs() {
    // Sync checkboxes
    document.querySelectorAll('[data-dept-filter]').forEach(cb => {
      cb.checked = state.selectedDepartments.includes(cb.value);
    });
    document.querySelectorAll('[data-type-filter]').forEach(cb => {
      cb.checked = state.selectedTypes.includes(cb.value);
    });
    document.querySelectorAll('[data-price-filter]').forEach(cb => {
      cb.checked = state.selectedPriceRanges.includes(cb.value);
    });
    document.querySelectorAll('.size-pill-btn').forEach(btn => {
      const s = btn.getAttribute('data-size');
      if (state.selectedSizes.includes(s)) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
    document.querySelectorAll('[data-rating-filter]').forEach(rb => {
      rb.checked = Number(rb.value) === state.minRating;
    });
  }

  function resetAllFilters() {
    state.searchQuery = '';
    state.selectedDepartments = [];
    state.selectedTypes = [];
    state.selectedPriceRanges = [];
    state.selectedSizes = [];
    state.minRating = 0;
    state.sortBy = 'recommended';

    if (elements.searchInput) elements.searchInput.value = '';
    const headerSearchInput = document.getElementById('searchInput');
    if (headerSearchInput) headerSearchInput.value = '';
    if (elements.searchClearBtn) elements.searchClearBtn.style.display = 'none';
    if (elements.sortSelect) elements.sortSelect.value = 'recommended';

    syncFilterInputs();
    applyFiltersAndSort();
    showToast('All filters have been reset.');
  }

  // -------------------------------------------------------------
  // Cart Actions (Synchronized via localStorage)
  // -------------------------------------------------------------
  function addToCart(productId, qty = 1, selectedSize = null) {
    const existing = state.cart.find(i => i.id === productId);
    if (existing) {
      existing.quantity += qty;
    } else {
      state.cart.push({ id: productId, quantity: qty, size: selectedSize });
    }

    saveCart();
    updateCartUI();

    const product = state.products.find(p => p.id === productId);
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
          <svg class="cart-empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <path d="M16 10a4 4 0 0 1-8 0"></path>
          </svg>
          <h4 style="font-family: var(--font-serif); font-size: 1.15rem; color: var(--text-main);">Your bag is empty</h4>
          <p style="font-size: 0.8rem;">Explore our clothing collection and add styles to your bag.</p>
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
      // Find either in clothing products or landing page products
      let product = state.products.find(p => p.id === item.id);
      if (!product && window.SAMPLE_PRODUCTS) {
        product = window.SAMPLE_PRODUCTS.find(p => p.id === item.id);
      }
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
                <button type="button" class="qty-btn" data-qty-dec="${item.id}">−</button>
                <span class="qty-value">${item.quantity}</span>
                <button type="button" class="qty-btn" data-qty-inc="${item.id}">+</button>
              </div>
              <button type="button" class="cart-item-remove-btn" data-cart-remove="${item.id}">Remove</button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    // Attach cart steppers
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

    const tax = Math.round(subtotal * 0.18);
    const grandTotal = subtotal;

    if (elements.cartSubtotal) elements.cartSubtotal.textContent = formatINR(subtotal);
    if (elements.cartTax) elements.cartTax.textContent = formatINR(tax);
    if (elements.cartTotal) elements.cartTotal.textContent = formatINR(grandTotal);

    if (elements.freeShippingMeter) {
      if (subtotal >= state.freeShippingThreshold) {
        elements.freeShippingMeter.innerHTML = `
          <span style="color: #2E7D32; font-weight: 600;">✓ You have unlocked FREE Express Delivery!</span>
          <div class="meter-bar"><div class="meter-fill" style="width: 100%; background-color: #2E7D32;"></div></div>
        `;
      } else {
        const remaining = state.freeShippingThreshold - subtotal;
        const percent = Math.min(100, Math.round((subtotal / state.freeShippingThreshold) * 100));
        elements.freeShippingMeter.innerHTML = `
          <span>Add <strong>${formatINR(remaining)}</strong> more for <strong>FREE Delivery</strong></span>
          <div class="meter-bar"><div class="meter-fill" style="width: ${percent}%"></div></div>
        `;
      }
    }
  }

  function openCartDrawer() {
    if (elements.cartDrawer) elements.cartDrawer.classList.add('is-open');
    if (elements.cartBackdrop) elements.cartBackdrop.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function closeCartDrawer() {
    if (elements.cartDrawer) elements.cartDrawer.classList.remove('is-open');
    if (elements.cartBackdrop) elements.cartBackdrop.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  // -------------------------------------------------------------
  // Wishlist Actions
  // -------------------------------------------------------------
  function toggleWishlist(productId) {
    const idx = state.wishlist.indexOf(productId);
    const product = state.products.find(p => p.id === productId);

    if (idx > -1) {
      state.wishlist.splice(idx, 1);
      showToast(`Removed "${product ? product.name : 'Item'}" from wishlist.`);
    } else {
      state.wishlist.push(productId);
      showToast(`Added "${product ? product.name : 'Item'}" to wishlist.`);
    }

    saveWishlist();
    updateWishlistUI();
    renderProducts();
  }

  function updateWishlistUI() {
    const count = state.wishlist.length;
    if (elements.wishlistBadge) {
      elements.wishlistBadge.textContent = count;
      elements.wishlistBadge.style.display = count > 0 ? 'flex' : 'none';
    }
  }

  // -------------------------------------------------------------
  // Quick View Modal
  // -------------------------------------------------------------
  function openQuickView(productId) {
    const product = state.products.find(p => p.id === productId);
    if (!product || !elements.quickViewModal || !elements.quickViewContent) return;

    const isWishlisted = state.wishlist.includes(product.id);
    let selectedSize = product.sizes ? product.sizes[0] : null;

    elements.quickViewContent.innerHTML = `
      <div class="quickview-grid">
        <div class="quickview-image-pane">
          <img src="${product.image}" alt="${product.name}" class="quickview-img" />
        </div>
        <div class="quickview-details-pane">
          <div>
            <span class="product-category-tag">${product.department} • ${product.type}</span>
            <h2 class="quickview-title" style="margin-top: 6px;">${product.name}</h2>
          </div>

          <div class="product-rating">
            <span class="stars-row">★</span>
            <span class="rating-score">${product.rating.toFixed(1)}</span>
            <span class="review-count">(${product.reviewsCount} customer reviews)</span>
          </div>

          <div class="product-pricing">
            <span class="current-price" style="font-size: 1.4rem;">${formatINR(product.price)}</span>
            ${product.originalPrice ? `<span class="original-price" style="font-size: 0.95rem;">${formatINR(product.originalPrice)}</span>` : ''}
            ${product.discount ? `<span class="discount-tag">${product.discount}</span>` : ''}
          </div>

          <p class="quickview-desc">${product.description || 'Premium wardrobe essential tailored for effortless daily elegance.'}</p>

          ${product.sizes && product.sizes.length > 0 ? `
            <div>
              <label style="font-size: 0.75rem; font-weight: 600; text-transform: uppercase; color: var(--text-main); display: block; margin-bottom: 6px;">Select Size</label>
              <div class="size-pills-grid" id="modalSizePills">
                ${product.sizes.map((s, idx) => `
                  <button type="button" class="size-pill-btn ${idx === 0 ? 'active' : ''}" data-modal-size="${s}">${s}</button>
                `).join('')}
              </div>
            </div>
          ` : ''}

          <div style="display: flex; gap: 12px; margin-top: 14px;">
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

    document.querySelectorAll('[data-modal-size]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-modal-size]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedSize = btn.getAttribute('data-modal-size');
      });
    });

    document.getElementById('modalAddToCartBtn')?.addEventListener('click', () => {
      addToCart(product.id, 1, selectedSize);
      closeQuickView();
      openCartDrawer();
    });

    document.getElementById('modalWishlistBtn')?.addEventListener('click', () => {
      toggleWishlist(product.id);
      closeQuickView();
    });

    elements.quickViewModal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function closeQuickView() {
    if (elements.quickViewModal) elements.quickViewModal.classList.remove('is-open');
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
    // 1. Search with Live Debounce & Clear Control
    const headerSearchInput = document.getElementById('searchInput');
    const headerSearchForm = document.getElementById('searchForm');

    if (headerSearchInput) {
      headerSearchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        if (elements.searchInput) elements.searchInput.value = e.target.value;
        if (elements.searchClearBtn) {
          elements.searchClearBtn.style.display = state.searchQuery.length > 0 ? 'flex' : 'none';
        }
        applyFiltersAndSort();
      });
    }

    if (headerSearchForm) {
      headerSearchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        applyFiltersAndSort();
      });
    }

    elements.searchInput?.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      if (headerSearchInput) headerSearchInput.value = e.target.value;
      if (elements.searchClearBtn) {
        elements.searchClearBtn.style.display = state.searchQuery.length > 0 ? 'flex' : 'none';
      }
      applyFiltersAndSort();
    });

    elements.searchClearBtn?.addEventListener('click', () => {
      state.searchQuery = '';
      if (elements.searchInput) elements.searchInput.value = '';
      if (headerSearchInput) headerSearchInput.value = '';
      elements.searchClearBtn.style.display = 'none';
      applyFiltersAndSort();
    });

    // 2. Sort Select
    elements.sortSelect?.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      applyFiltersAndSort();
    });

    // 3. Department Checkboxes
    document.querySelectorAll('[data-dept-filter]').forEach(cb => {
      cb.addEventListener('change', () => {
        const val = cb.value;
        if (cb.checked) {
          if (!state.selectedDepartments.includes(val)) state.selectedDepartments.push(val);
        } else {
          state.selectedDepartments = state.selectedDepartments.filter(d => d !== val);
        }
        applyFiltersAndSort();
      });
    });

    // 4. Type Checkboxes
    document.querySelectorAll('[data-type-filter]').forEach(cb => {
      cb.addEventListener('change', () => {
        const val = cb.value;
        if (cb.checked) {
          if (!state.selectedTypes.includes(val)) state.selectedTypes.push(val);
        } else {
          state.selectedTypes = state.selectedTypes.filter(t => t !== val);
        }
        applyFiltersAndSort();
      });
    });

    // 5. Price Range Checkboxes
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

    // 6. Size Buttons
    document.querySelectorAll('.size-pill-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const s = btn.getAttribute('data-size');
        const idx = state.selectedSizes.indexOf(s);
        if (idx > -1) {
          state.selectedSizes.splice(idx, 1);
          btn.classList.remove('active');
        } else {
          state.selectedSizes.push(s);
          btn.classList.add('active');
        }
        applyFiltersAndSort();
      });
    });

    // 7. Rating Radios
    document.querySelectorAll('[data-rating-filter]').forEach(rb => {
      rb.addEventListener('change', () => {
        if (rb.checked) {
          state.minRating = Number(rb.value);
          applyFiltersAndSort();
        }
      });
    });

    // 8. Clear Filters Buttons
    elements.clearFiltersBtn?.addEventListener('click', resetAllFilters);

    // 9. Mobile Filters Drawer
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

    // 10. Cart Drawer
    elements.cartBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      openCartDrawer();
    });
    elements.cartCloseBtn?.addEventListener('click', closeCartDrawer);
    elements.cartBackdrop?.addEventListener('click', closeCartDrawer);
    elements.clearCartBtn?.addEventListener('click', clearCart);

    // 11. Wishlist Navbar Button (Show wishlisted clothing items)
    elements.wishlistBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      if (state.wishlist.length === 0) {
        showToast('Your wishlist is empty. Tap the heart on any style to save it.');
      } else {
        state.filteredProducts = state.products.filter(p => state.wishlist.includes(p.id));
        renderProducts();
        updateResultsCount();
        showToast(`Showing ${state.filteredProducts.length} saved clothing items.`);
      }
    });

    // 12. Quick View Modal Close
    elements.quickViewCloseBtn?.addEventListener('click', closeQuickView);
    elements.quickViewModal?.addEventListener('click', (e) => {
      if (e.target === elements.quickViewModal) closeQuickView();
    });

    // 13. Mobile Nav Drawer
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
