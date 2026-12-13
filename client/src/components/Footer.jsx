import React from 'react';
import { Link } from 'react-router-dom';

/**
 * TechMart — Site Footer Component
 * Demonstrates: Functional component, semantic markup, external and internal link organization
 */
export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          {/* Brand Column */}
          <div className="footer-brand">
            <h3>TECHMART</h3>
            <p>
              Curated precision electronics, minimalist lifestyle essentials, and contemporary
              apparel engineered with uncompromising craftsmanship.
            </p>
          </div>

          {/* Catalogues Column */}
          <div className="footer-col">
            <h4>Catalogues</h4>
            <ul>
              <li><Link to="/electronics">Electronics</Link></li>
              <li><Link to="/clothing">Clothing & Apparel</Link></li>
              <li><Link to="/home-kitchen">Home & Kitchen</Link></li>
              <li><Link to="/personal-beauty">Personal Care</Link></li>
            </ul>
          </div>

          {/* Account Column */}
          <div className="footer-col">
            <h4>Account</h4>
            <ul>
              <li><Link to="/login">Sign In</Link></li>
              <li><Link to="/register">Create Account</Link></li>
              <li><a href="/api/health" target="_blank" rel="noreferrer">API Health</a></li>
            </ul>
          </div>

          {/* Platform Architecture */}
          <div className="footer-col">
            <h4>Architecture</h4>
            <p style={{ color: '#949494', fontSize: '0.85rem', lineHeight: '1.6' }}>
              Full-Stack College Project powered by Express 5, MongoDB Atlas, and React.
            </p>
          </div>
        </div>

        {/* Footer Bottom Bar */}
        <div className="footer-bottom">
          <p>&copy; {currentYear} TechMart Inc. All rights reserved.</p>
          <p>Phase 4A: React Infrastructure Foundation</p>
        </div>
      </div>
    </footer>
  );
}
