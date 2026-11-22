/**
 * TechMart — Header Authentication State Manager
 * Synchronizes user session across pages (Landing Page, Clothing Catalogue, etc.)
 * Strictly verifies authentication against the backend via GET /api/auth/me
 */

(function () {
  'use strict';

  // Run on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHeaderAuth);
  } else {
    initHeaderAuth();
  }

  function initHeaderAuth() {
    syncHeaderAuthState();
  }

  /**
   * Queries the backend session endpoint to determine actual authentication state.
   * Does NOT rely on client-side booleans or unverified flags.
   */
  async function syncHeaderAuthState() {
    try {
      const res = await fetch('/api/auth/me', {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        credentials: 'include'
      });

      if (res.ok) {
        const data = await res.json();
        if (data && data.authenticated && data.user) {
          renderAuthenticatedHeader(data.user);
          return;
        }
      }

      // 401 or non-authenticated
      renderUnauthenticatedHeader();
    } catch (err) {
      console.warn('[TechMart Auth] Session check encountered an error:', err);
      renderUnauthenticatedHeader();
    }
  }

  /**
   * Render authenticated state in desktop header and mobile menu
   * @param {object} user { id, name, email }
   */
  function renderAuthenticatedHeader(user) {
    const desktopSlot = document.getElementById('headerAuthSlot') || 
      document.querySelector('.nav-right .login-link')?.parentElement;

    const firstName = (user.name || 'Account').split(' ')[0];

    if (desktopSlot) {
      desktopSlot.innerHTML = `
        <div class="account-menu-wrapper" id="accountMenuWrapper">
          <button 
            type="button" 
            class="account-btn" 
            id="accountBtn" 
            aria-expanded="false" 
            aria-haspopup="true" 
            title="Account Menu"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
            <span class="account-name">Hi, ${escapeHTML(firstName)}</span>
            <svg class="dropdown-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </button>

          <div class="account-dropdown" id="accountDropdown" role="menu">
            <div class="account-dropdown-header">
              <span class="account-user-name">${escapeHTML(user.name)}</span>
              <span class="account-user-email">${escapeHTML(user.email)}</span>
            </div>
            <div class="account-dropdown-divider"></div>
            <button type="button" class="account-dropdown-item logout-btn" id="logoutBtn" role="menuitem">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                <polyline points="16 17 21 12 16 7"></polyline>
                <line x1="21" y1="12" x2="9" y2="12"></line>
              </svg>
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      `;

      setupDropdownEvents();
    }

    // Mobile Navigation Drawer Slot
    const mobileSlot = document.getElementById('mobileAuthSlot') || 
      document.querySelector('.mobile-nav-drawer a[href*="login.html"]')?.parentElement;

    if (mobileSlot) {
      mobileSlot.innerHTML = `
        <div class="mobile-auth-authenticated">
          <div class="mobile-user-info">
            <span class="mobile-user-greeting">Signed in as</span>
            <span class="mobile-user-name">${escapeHTML(user.name)}</span>
            <span class="mobile-user-email">${escapeHTML(user.email)}</span>
          </div>
          <button type="button" class="mobile-logout-btn" id="mobileLogoutBtn">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
              <polyline points="16 17 21 12 16 7"></polyline>
              <line x1="21" y1="12" x2="9" y2="12"></line>
            </svg>
            <span>Sign Out</span>
          </button>
        </div>
      `;

      document.getElementById('mobileLogoutBtn')?.addEventListener('click', handleLogout);
    }
  }

  /**
   * Render unauthenticated state (standard Login link)
   */
  function renderUnauthenticatedHeader() {
    const desktopSlot = document.getElementById('headerAuthSlot') || 
      document.querySelector('.nav-right .account-menu-wrapper')?.parentElement;

    if (desktopSlot) {
      desktopSlot.innerHTML = `
        <a href="login.html" class="login-link" title="Account Sign In">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
            <circle cx="12" cy="7" r="4"></circle>
          </svg>
          <span>Login</span>
        </a>
      `;
    }

    const mobileSlot = document.getElementById('mobileAuthSlot') || 
      document.querySelector('.mobile-nav-drawer .mobile-auth-authenticated')?.parentElement;

    if (mobileSlot) {
      mobileSlot.innerHTML = `
        <a href="login.html" class="mobile-nav-link" style="color: var(--text-main); font-weight: 600; margin-top: 10px;">
          Account Login / Register
        </a>
      `;
    }
  }

  /**
   * Setup click, escape, and blur events for the account menu dropdown
   */
  function setupDropdownEvents() {
    const accountBtn = document.getElementById('accountBtn');
    const dropdown = document.getElementById('accountDropdown');
    const logoutBtn = document.getElementById('logoutBtn');

    if (!accountBtn || !dropdown) return;

    // Toggle dropdown
    accountBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = dropdown.classList.contains('is-open');
      if (isOpen) {
        closeDropdown();
      } else {
        openDropdown();
      }
    });

    // Close when clicking outside
    document.addEventListener('click', (e) => {
      if (!dropdown.contains(e.target) && !accountBtn.contains(e.target)) {
        closeDropdown();
      }
    });

    // Close on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeDropdown();
      }
    });

    // Logout click
    logoutBtn?.addEventListener('click', handleLogout);

    function openDropdown() {
      dropdown.classList.add('is-open');
      accountBtn.setAttribute('aria-expanded', 'true');
    }

    function closeDropdown() {
      dropdown.classList.remove('is-open');
      accountBtn.setAttribute('aria-expanded', 'false');
    }
  }

  /**
   * Performs server-side sign-out and updates UI
   */
  async function handleLogout() {
    try {
      const res = await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        credentials: 'include'
      });

      if (res.ok) {
        localStorage.removeItem('techmart_user');
        renderUnauthenticatedHeader();
      } else {
        console.error('Logout request failed');
        // Fallback UI update
        renderUnauthenticatedHeader();
      }
    } catch (err) {
      console.error('Logout error:', err);
      renderUnauthenticatedHeader();
    }
  }

  function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>'"]/g, tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag));
  }

  // Expose global method for other scripts to request a re-sync
  window.syncHeaderAuthState = syncHeaderAuthState;

})();
