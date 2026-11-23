/**
 * TechMart — E-Commerce Application Logic
 * Phase 1: Landing Page Dynamic UI, Cart & Wishlist State Management
 */

(function () {
  'use strict';

  // -------------------------------------------------------------
  // Application State
  // -------------------------------------------------------------
  const state = {
    products: [],
    categories: [],
    cart: [],
    wishlist: [],
    activeCategory: 'all',
    searchQuery: '',
    sortBy: 'featured',
    freeShippingThreshold: 3000 // INR ₹3,000 threshold
  };

  // -------------------------------------------------------------
  // DOM Elements
  // -------------------------------------------------------------
  const elements = {
    header: document.getElementById('siteHeader'),
    categoriesGrid: document.getElementById('categoriesGrid'),
    productsGrid: document.getElementById('productsGrid'),
    filterPills: document.getElementById('filterPills'),
    sortSelect: document.getElementById('sortSelect'),
    searchInput: document.getElementById('searchInput'),
    searchForm: document.getElementById('searchForm'),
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
    newsletterForm: document.getElementById('newsletterForm'),
    checkoutBtn: document.getElementById('checkoutBtn'),
    clearCartBtn: document.getElementById('clearCartBtn')
  };

  // -------------------------------------------------------------
  // Formatters
  // -------------------------------------------------------------
  function formatINR(amount) {
    return '₹' + Number(amount).toLocaleString('en-IN');
  }

  // -------------------------------------------------------------
  // LocalStorage Persistence
  // -------------------------------------------------------------
  function loadPersistedState() {
    try {
      const savedCart = localStorage.getItem('techmart_cart');
      if (savedCart) state.cart = JSON.parse(savedCart);

      const savedWishlist = localStorage.getItem('techmart_wishlist');
      if (savedWishlist) state.wishlist = JSON.parse(savedWishlist);
    } catch (e) {
      console.warn('LocalStorage read error:', e);
    }
  }

  function saveCart() {
    try {
      localStorage.setItem('techmart_cart', JSON.stringify(state.cart));
    } catch (e) {
      console.warn('LocalStorage write error:', e);
    }
  }

  function saveWishlist() {
    try {
      localStorage.setItem('techmart_wishlist', JSON.stringify(state.wishlist));
    } catch (e) {
      console.warn('LocalStorage write error:', e);
    }
  }

  // -------------------------------------------------------------
  // Data Loading & API Fallback
  // -------------------------------------------------------------
  async function loadInitialData() {
    // 1. Load Categories
    if (window.SAMPLE_CATEGORIES && window.SAMPLE_CATEGORIES.length > 0) {
      state.categories = window.SAMPLE_CATEGORIES;
    }

    // 2. Load Products (First attempt API or local JSON; fallback to window.SAMPLE_PRODUCTS)
    try {
      const response = await fetch('/api/products');
      if (response.ok) {
        state.products = await response.json();
      } else {
        throw new Error('API unavailable, trying local JSON');
      }
    } catch (err) {
      try {
        const localResponse = await fetch('data/products.json');
        if (localResponse.ok) {
          state.products = await localResponse.json();
        } else {
          throw new Error('Local JSON fetch unavailable');
        }
      } catch (innerErr) {
        // Ultimate fallback to data.js window object
        state.products = window.SAMPLE_PRODUCTS || [];
      }
    }

    // Render components
    renderCategories();
    renderProducts();
    updateCartUI();
    updateWishlistUI();
  }

  // -------------------------------------------------------------
  // Render Categories Grid
  // -------------------------------------------------------------
  function renderCategories() {
    if (!elements.categoriesGrid) return;
    elements.categoriesGrid.innerHTML = state.categories.map(cat => `
      <article class="category-card" data-category="${cat.filterKey}" role="button" tabindex="0" aria-label="Explore ${cat.name}">
        <div class="category-img-box">
          <img 
            src="${cat.image}" 
            alt="${cat.name}" 
            class="category-img" 
            loading="lazy"
            onerror="this.parentElement.innerHTML='<div class=\\'image-placeholder\\'><span>${cat.name}</span></div>'"
          />
        </div>
        <div class="category-content">
          <h3 class="category-name">${cat.name}</h3>
          <p class="category-meta">${cat.count} Items</p>
        </div>
      </article>
    `).join('');

    // Attach click listeners to category cards
    elements.categoriesGrid.querySelectorAll('.category-card').forEach(card => {
      card.addEventListener('click', () => {
        const catKey = card.getAttribute('data-category');
        if (catKey === 'Fashion') {
          window.location.href = 'clothing.html';
          return;
        }
        selectCategory(catKey);
        scrollToProducts();
      });

      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const catKey = card.getAttribute('data-category');
          if (catKey === 'Fashion') {
            window.location.href = 'clothing.html';
            return;
          }
          selectCategory(catKey);
          scrollToProducts();
        }
      });
    });
  }

  // -------------------------------------------------------------
  // Product Filtering & Sorting Pipeline
  // -------------------------------------------------------------
  function getFilteredProducts() {
    let list = [...state.products];

    // Filter by category
    if (state.activeCategory === 'wishlist-only') {
      list = list.filter(p => state.wishlist.includes(p.id));
    } else if (state.activeCategory !== 'all') {
      list = list.filter(p => p.category.toLowerCase() === state.activeCategory.toLowerCase());
    }

    // Filter by search query
    if (state.searchQuery.trim() !== '') {
      const q = state.searchQuery.toLowerCase().trim();
      list = list.filter(p => 
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.subcategory && p.subcategory.toLowerCase().includes(q)) ||
        (p.description && p.description.toLowerCase().includes(q))
      );
    }

    // Sorting
    if (state.sortBy === 'price-low') {
      list.sort((a, b) => a.price - b.price);
    } else if (state.sortBy === 'price-high') {
      list.sort((a, b) => b.price - a.price);
    } else if (state.sortBy === 'rating') {
      list.sort((a, b) => b.rating - a.rating);
    }

    return list;
  }

  // -------------------------------------------------------------
  // Render Featured Products Grid
  // -------------------------------------------------------------
  function renderProducts() {
    if (!elements.productsGrid) return;

    const filtered = getFilteredProducts();

    if (filtered.length === 0) {
      elements.productsGrid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 60px 20px;">
          <h3 style="font-family: var(--font-serif); font-size: 1.5rem; margin-bottom: 8px;">No Products Found</h3>
          <p style="color: var(--text-muted); font-size: 0.9rem; margin-bottom: 20px;">
            ${state.activeCategory === 'wishlist-only' ? 'Your wishlist is currently empty.' : 'Try adjusting your search terms or filter selection.'}
          </p>
          <button class="btn btn-secondary btn-sm" id="resetFiltersBtn">Reset All Filters</button>
        </div>
      `;
      const resetBtn = document.getElementById('resetFiltersBtn');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          state.activeCategory = 'all';
          state.searchQuery = '';
          if (elements.searchInput) elements.searchInput.value = '';
          updateFilterPillsUI();
          renderProducts();
        });
      }
      return;
    }

    elements.productsGrid.innerHTML = filtered.map(product => {
      const isWishlisted = state.wishlist.includes(product.id);
      const badgeHtml = product.badge 
        ? `<span class="product-badge ${product.badge === 'SALE' ? 'sale' : ''}">${product.badge}</span>` 
        : '';

      const discountHtml = product.discount 
        ? `<span class="discount-tag">${product.discount}</span>` 
        : '';

      const originalPriceHtml = product.originalPrice 
        ? `<span class="original-price">${formatINR(product.originalPrice)}</span>` 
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
              <svg width="18" height="18" viewBox="0 0 24 24" fill="${isWishlisted ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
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
              <span class="rating-score">${product.rating.toFixed(1)}</span>
              <span class="review-count">(${product.reviewsCount})</span>
            </div>

            <div class="product-pricing">
              <span class="current-price">${formatINR(product.price)}</span>
              ${originalPriceHtml}
              ${discountHtml}
            </div>

            <div class="product-actions">
              <button type="button" class="add-to-cart-btn" data-add-cart="${product.id}">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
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

    attachProductCardEvents();
  }

  // -------------------------------------------------------------
  // Card Event Listeners
  // -------------------------------------------------------------
  function attachProductCardEvents() {
    // Add to Cart
    elements.productsGrid.querySelectorAll('[data-add-cart]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = btn.getAttribute('data-add-cart');
        addToCart(id);

        btn.classList.add('added');
        btn.innerHTML = `
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
          <span>Added</span>
        `;
        setTimeout(() => {
          btn.classList.remove('added');
          btn.innerHTML = `
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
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
    elements.productsGrid.querySelectorAll('[data-wishlist-id]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-wishlist-id');
        toggleWishlist(id);
      });
    });

    // Quick View
    elements.productsGrid.querySelectorAll('[data-quickview-id]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = btn.getAttribute('data-quickview-id');
        openQuickView(id);
      });
    });
  }

  // -------------------------------------------------------------
  // Cart Logic
  // -------------------------------------------------------------
  function addToCart(productId, qty = 1) {
    const existing = state.cart.find(item => item.id === productId);
    if (existing) {
      existing.quantity += qty;
    } else {
      state.cart.push({ id: productId, quantity: qty });
    }

    saveCart();
    updateCartUI();

    const product = state.products.find(p => p.id === productId);
    if (product) {
      showToast(`Added "${product.name}" to your shopping bag.`);
    }

    // Badge pop animation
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
    state.cart = state.cart.filter(item => item.id !== productId);
    saveCart();
    updateCartUI();
    showToast('Item removed from cart.');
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

    // Cart items list in drawer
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
          <p style="font-size: 0.8rem;">Discover our curated collection of electronics and essentials.</p>
          <button class="btn btn-primary btn-sm" id="cartStartShoppingBtn" style="margin-top: 10px;">
            Start Shopping
          </button>
        </div>
      `;
      const startBtn = document.getElementById('cartStartShoppingBtn');
      if (startBtn) {
        startBtn.addEventListener('click', () => {
          closeCartDrawer();
          scrollToProducts();
        });
      }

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
      const product = state.products.find(p => p.id === item.id);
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

    // Attach cart item controls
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

    // Subtotal & Tax Calculation (GST included / breakdown)
    const tax = Math.round(subtotal * 0.18);
    const grandTotal = subtotal;

    if (elements.cartSubtotal) elements.cartSubtotal.textContent = formatINR(subtotal);
    if (elements.cartTax) elements.cartTax.textContent = formatINR(tax);
    if (elements.cartTotal) elements.cartTotal.textContent = formatINR(grandTotal);

    // Free shipping calculation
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
          <span>Add <strong>${formatINR(remaining)}</strong> more to qualify for <strong>FREE Delivery</strong></span>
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
  // Wishlist Logic
  // -------------------------------------------------------------
  function toggleWishlist(productId) {
    const idx = state.wishlist.indexOf(productId);
    const product = state.products.find(p => p.id === productId);

    if (idx > -1) {
      state.wishlist.splice(idx, 1);
      showToast(`Removed "${product ? product.name : 'Item'}" from your wishlist.`);
    } else {
      state.wishlist.push(productId);
      showToast(`Added "${product ? product.name : 'Item'}" to your wishlist.`);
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
  // Quick View Modal Logic
  // -------------------------------------------------------------
  function openQuickView(productId) {
    const product = state.products.find(p => p.id === productId);
    if (!product || !elements.quickViewModal || !elements.quickViewContent) return;

    const isWishlisted = state.wishlist.includes(product.id);

    elements.quickViewContent.innerHTML = `
      <div class="quickview-grid">
        <div class="quickview-image-pane">
          <img src="${product.image}" alt="${product.name}" class="quickview-img" />
        </div>
        <div class="quickview-details-pane">
          <div>
            <span class="product-category-tag">${product.category} • ${product.subcategory || ''}</span>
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

          <p class="quickview-desc">${product.description || 'Premium craftsmanship engineered for exceptional performance and daily reliability.'}</p>

          <div style="display: flex; align-items: center; gap: 8px; font-size: 0.78rem; color: #2E7D32; font-weight: 500;">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            <span>In Stock • Ready for 48-hr Dispatch</span>
          </div>

          <div style="display: flex; gap: 12px; margin-top: 10px;">
            <button type="button" class="btn btn-primary" id="modalAddToCartBtn" style="flex: 1;">
              Add to Shopping Bag
            </button>
            <button type="button" class="btn btn-secondary btn-icon" id="modalWishlistBtn" title="Wishlist" aria-label="Wishlist">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="${isWishlisted ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
              </svg>
            </button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('modalAddToCartBtn')?.addEventListener('click', () => {
      addToCart(product.id);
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
  // Filter & Category Navigation
  // -------------------------------------------------------------
  function selectCategory(categoryKey) {
    if (categoryKey === 'Personal & Beauty Care') {
      state.activeCategory = 'Beauty & Personal Care';
    } else {
      state.activeCategory = categoryKey;
    }
    updateFilterPillsUI();
    renderProducts();
  }

  function updateFilterPillsUI() {
    if (!elements.filterPills) return;
    elements.filterPills.querySelectorAll('.filter-pill').forEach(pill => {
      const cat = pill.getAttribute('data-filter');
      if (cat.toLowerCase() === state.activeCategory.toLowerCase()) {
        pill.classList.add('active');
      } else {
        pill.classList.remove('active');
      }
    });
  }

  function scrollToProducts() {
    const section = document.getElementById('productsSection');
    if (section) {
      section.scrollIntoView({ behavior: 'smooth' });
    }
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
  // Setup Global Event Listeners
  // -------------------------------------------------------------
  function setupEventListeners() {
    // Header scroll shadow
    window.addEventListener('scroll', () => {
      if (window.scrollY > 20) {
        elements.header?.classList.add('is-scrolled');
      } else {
        elements.header?.classList.remove('is-scrolled');
      }
    });

    // Cart open / close
    elements.cartBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      openCartDrawer();
    });

    elements.cartCloseBtn?.addEventListener('click', closeCartDrawer);
    elements.cartBackdrop?.addEventListener('click', closeCartDrawer);

    // Wishlist navbar button: filter to show wishlisted products
    elements.wishlistBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      if (state.wishlist.length === 0) {
        showToast('Your wishlist is empty. Tap the heart on any product to save it.');
      } else {
        state.activeCategory = 'wishlist-only';
        updateFilterPillsUI();
        renderProducts();
        scrollToProducts();
        showToast(`Showing ${state.wishlist.length} saved wishlist items.`);
      }
    });

    // Quick View Modal close
    elements.quickViewCloseBtn?.addEventListener('click', closeQuickView);
    elements.quickViewModal?.addEventListener('click', (e) => {
      if (e.target === elements.quickViewModal) closeQuickView();
    });

    // Keyboard ESC to close modal & drawer
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeCartDrawer();
        closeQuickView();
        closeMobileDrawer();
      }
    });

    // Filter pills
    if (elements.filterPills) {
      elements.filterPills.querySelectorAll('.filter-pill').forEach(pill => {
        pill.addEventListener('click', () => {
          const filter = pill.getAttribute('data-filter');
          selectCategory(filter);
        });
      });
    }

    // Sort select
    elements.sortSelect?.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      renderProducts();
    });

    // Search input
    elements.searchInput?.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderProducts();
    });

    elements.searchForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      scrollToProducts();
    });

    // Clear cart action
    elements.clearCartBtn?.addEventListener('click', clearCart);

    // Prevent default jump for non-implemented footer/legal informational links
    document.querySelectorAll('.footer-link, .legal-link').forEach(link => {
      if (link.getAttribute('href') === '#') {
        link.addEventListener('click', (e) => {
          e.preventDefault();
        });
      }
    });

    // Newsletter submit
    elements.newsletterForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const emailInput = document.getElementById('newsletterEmail');
      if (emailInput && emailInput.value) {
        showToast(`Thank you! ${emailInput.value} has been subscribed to the TechMart Circle.`);
        emailInput.value = '';
      }
    });

    // Mobile Drawer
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

    // Mobile links
    document.querySelectorAll('.mobile-nav-link').forEach(link => {
      link.addEventListener('click', () => {
        closeMobileDrawer();
        const cat = link.getAttribute('data-mobile-cat');
        if (cat) {
          selectCategory(cat);
          scrollToProducts();
        }
      });
    });

    // Hero buttons
    document.getElementById('heroShopNowBtn')?.addEventListener('click', () => {
      scrollToProducts();
    });

    document.getElementById('heroExploreCategoriesBtn')?.addEventListener('click', () => {
      document.getElementById('categoriesSection')?.scrollIntoView({ behavior: 'smooth' });
    });

    document.getElementById('promoBannerBtn')?.addEventListener('click', () => {
      selectCategory('Electronics');
      scrollToProducts();
    });
  }

  // -------------------------------------------------------------
  // App Bootstrapper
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
