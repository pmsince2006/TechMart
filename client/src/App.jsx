import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { WishlistProvider } from './context/WishlistContext.jsx';
import AppRoutes from './routes/AppRoutes.jsx';

/**
 * TechMart — Root React Application Component
 * 
 * Provider Hierarchy:
 * 1. BrowserRouter: Supplies routing context to all subcomponents
 * 2. AuthProvider: Manages global authentication, user session, and auth actions
 * 3. CartProvider: Manages cart state via useReducer, action dispatchers, and derived totals
 * 4. WishlistProvider: Manages user-scoped saved products with MongoDB backend sync
 * 5. AppRoutes: Declarative routes and layouts
 */
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <AppRoutes />
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
