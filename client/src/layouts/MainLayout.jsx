import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from '../components/Header.jsx';
import Footer from '../components/Footer.jsx';
import CartDrawer from '../components/CartDrawer.jsx';

/**
 * TechMart — Main Application Layout
 * 
 * Demonstrates:
 * - Layout wrapper pattern with React Router Outlet
 * - Global CartDrawer integration available on all views
 * - Consistent Header placement
 * - Conditional Footer: strictly hidden on /products/:id per requirement
 */
export default function MainLayout() {
  const location = useLocation();
  const pathname = location.pathname;
  const isProductDetails = pathname.startsWith('/products/');
  const isNoHeaderFooter = pathname === '/wishlist' || pathname === '/login' || pathname === '/register';

  return (
    <div className={`app-shell ${isProductDetails ? 'product-details-shell' : ''} ${isNoHeaderFooter ? 'no-header-footer-shell' : ''}`}>
      {!isNoHeaderFooter && <Header />}
      <CartDrawer />
      <main className={`main-content ${isProductDetails ? 'product-details-main' : ''} ${isNoHeaderFooter ? 'no-header-footer-main' : ''}`}>
        <Outlet />
      </main>
      {!isProductDetails && !isNoHeaderFooter && <Footer />}
    </div>
  );
}
