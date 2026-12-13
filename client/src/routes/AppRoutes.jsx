import React from 'react';
import { Routes, Route } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout.jsx';
import Home from '../pages/Home.jsx';
import CategoryCatalogue from '../pages/CategoryCatalogue.jsx';
import ClothingCatalogue from '../pages/ClothingCatalogue.jsx';
import ProductDetails from '../pages/ProductDetails.jsx';
import Wishlist from '../pages/Wishlist.jsx';
import Checkout from '../pages/Checkout.jsx';
import OrderHistory from '../pages/OrderHistory.jsx';
import OrderDetails from '../pages/OrderDetails.jsx';
import Login from '../pages/Login.jsx';
import Register from '../pages/Register.jsx';
import Profile from '../pages/Profile.jsx';
import AdminDashboard from '../pages/AdminDashboard.jsx';
import NotFound from '../pages/NotFound.jsx';
import ProtectedRoute from '../components/ProtectedRoute.jsx';

/**
 * TechMart — Application Route Configuration
 * 
 * Demonstrates:
 * - Complete declarative storefront route hierarchy
 * - Dynamic catalogue routes with server-side filtering
 * - Polymorphic clothing catalogue route
 * - Individual product details route (/products/:id)
 * - User-scoped wishlist route (/wishlist)
 * - Controlled authentication routes (Login, Register)
 * - Protected customer and role-based admin routes
 */
export default function AppRoutes() {
  return (
    <Routes>
      {/* Main Layout Route: renders Header, Navigation & Footer across all sub-routes */}
      <Route path="/" element={<MainLayout />}>
        {/* Index route: Storefront Homepage */}
        <Route index element={<Home />} />

        {/* Specialized Catalogue Routes matching Target Screenshots 4, 5, 6, 7 */}
        <Route
          path="electronics"
          element={
            <CategoryCatalogue
              categoryKey="Electronics"
              breadcrumb="Electronics"
              title="Electronics"
              subtitle="Hi-fi acoustics, precision computing, 4K displays, and minimalist personal tech engineered for longevity."
              searchPlaceholder="Search electronics by name or spec..."
            />
          }
        />
        <Route
          path="clothing"
          element={<ClothingCatalogue />}
        />
        <Route
          path="home-kitchen"
          element={
            <CategoryCatalogue
              categoryKey="Home & Kitchen"
              breadcrumb="Home & Kitchen"
              title="Home & Kitchen"
              subtitle="Architectural lighting, artisanal brew stations, enameled cast iron cookware, and modern home essentials."
              searchPlaceholder="Search home items, lighting, cookware..."
            />
          }
        />
        <Route
          path="personal-beauty"
          element={
            <CategoryCatalogue
              categoryKey="Beauty & Personal Care"
              breadcrumb="Personal & Beauty Care"
              title="Personal & Beauty Care"
              subtitle="Botanical multi molecular skincare, precision micro foil grooming, high velocity ionic haircare, and personal wellness."
              searchPlaceholder="Search skincare, grooming, wellness..."
            />
          }
        />

        {/* Product Details Route */}
        <Route path="products/:id" element={<ProductDetails />} />

        {/* Wishlist Route */}
        <Route path="wishlist" element={<Wishlist />} />

        {/* Checkout Route (Protected) */}
        <Route
          path="checkout"
          element={
            <ProtectedRoute>
              <Checkout />
            </ProtectedRoute>
          }
        />

        {/* Customer Order Management Routes (Protected) */}
        <Route
          path="orders"
          element={
            <ProtectedRoute>
              <OrderHistory />
            </ProtectedRoute>
          }
        />
        <Route
          path="orders/:id"
          element={
            <ProtectedRoute>
              <OrderDetails />
            </ProtectedRoute>
          }
        />

        {/* Authentication Routes */}
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />

        {/* Protected Routes (Require active authentication) */}
        <Route
          path="profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        {/* Catch-All 404 Route */}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
