import React from 'react';
import { NavLink } from 'react-router-dom';

/**
 * TechMart — Main Navigation Bar Component
 * 
 * Demonstrates:
 * - Functional component design
 * - Data-driven list rendering with unique keys
 * - React Router NavLink with active state styling
 * - Separation of navigation data from presentation markup
 */

// Centralized navigation items configuration matching Screenshot 2 & existing routes
const NAV_ITEMS = [
  { label: 'Home', path: '/' },
  { label: 'Electronics', path: '/electronics' },
  { label: 'Fashion', path: '/clothing' },
  { label: 'Home & Kitchen', path: '/home-kitchen' },
  { label: 'Personal & Beauty Care', path: '/personal-beauty' }
];

export default function Navbar({ onNavClick }) {
  return (
    <nav className="site-nav" aria-label="Main Navigation">
      <ul className="nav-links">
        {NAV_ITEMS.map((item) => (
          <li key={item.path} className="nav-item">
            <NavLink
              to={item.path}
              className={({ isActive }) =>
                isActive ? 'nav-link active' : 'nav-link'
              }
              onClick={onNavClick}
            >
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
