import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import api from '../services/api.js';
import { useAuth } from '../hooks/useAuth.js';

/**
 * TechMart — Wishlist Context
 * 
 * Demonstrates:
 * - React Context API for user-scoped saved items state
 * - Automatic synchronization with Express /api/wishlist backend
 * - Reactive state hydration on login / cleanup on logout
 * - Optimistic UI updates with rollback resilience
 * - O(1) membership lookup via Set-backed memoization
 */

export const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch current user's wishlist from backend
  const fetchWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setWishlist([]);
      setError(null);
      return;
    }

    setLoading(true);
    try {
      const data = await api.get('/api/wishlist');
      if (data && Array.isArray(data.wishlist)) {
        setWishlist(data.wishlist);
        setError(null);
      } else {
        setWishlist([]);
      }
    } catch (err) {
      // 401 is normal for anonymous visitors
      if (err.status !== 401) {
        setError(err.message || 'Failed to load wishlist.');
      }
      setWishlist([]);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  // Synchronize wishlist when auth status changes
  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist, user?.id]);

  // Fast O(1) membership check
  const wishlistIds = useMemo(() => {
    return new Set(wishlist.map((item) => item.id));
  }, [wishlist]);

  const isInWishlist = useCallback(
    (productId) => {
      if (!productId) return false;
      return wishlistIds.has(productId);
    },
    [wishlistIds]
  );

  /**
   * Adds product to authenticated user's wishlist
   * @param {object} product 
   * @returns {Promise<{ success: boolean, requiresAuth?: boolean, message?: string }>}
   */
  const addToWishlist = useCallback(
    async (product) => {
      if (!isAuthenticated) {
        return { success: false, requiresAuth: true, message: 'Please sign in to save items to your wishlist.' };
      }

      if (!product || !product.id) {
        return { success: false, message: 'Invalid product.' };
      }

      // Check if already in wishlist
      if (wishlistIds.has(product.id)) {
        return { success: true, message: 'Item is already in your wishlist.' };
      }

      // Optimistic update
      const previousWishlist = [...wishlist];
      setWishlist((prev) => [...prev, product]);

      try {
        const response = await api.post('/api/wishlist', { productId: product.id });
        if (response && Array.isArray(response.wishlist)) {
          setWishlist(response.wishlist);
        }
        return { success: true, message: 'Added to wishlist!' };
      } catch (err) {
        // Rollback on failure
        setWishlist(previousWishlist);
        return { success: false, message: err.message || 'Could not add to wishlist.' };
      }
    },
    [isAuthenticated, wishlist, wishlistIds]
  );

  /**
   * Removes product from authenticated user's wishlist
   * @param {string} productId 
   * @returns {Promise<{ success: boolean, requiresAuth?: boolean, message?: string }>}
   */
  const removeFromWishlist = useCallback(
    async (productId) => {
      if (!isAuthenticated) {
        return { success: false, requiresAuth: true };
      }

      if (!productId) return { success: false };

      // Optimistic update
      const previousWishlist = [...wishlist];
      setWishlist((prev) => prev.filter((p) => p.id !== productId));

      try {
        const response = await api.delete(`/api/wishlist/${productId}`);
        if (response && Array.isArray(response.wishlist)) {
          setWishlist(response.wishlist);
        }
        return { success: true, message: 'Removed from wishlist.' };
      } catch (err) {
        // Rollback on failure
        setWishlist(previousWishlist);
        return { success: false, message: err.message || 'Could not remove from wishlist.' };
      }
    },
    [isAuthenticated, wishlist]
  );

  /**
   * Toggles product in/out of wishlist
   * @param {object} product 
   * @returns {Promise<{ inWishlist: boolean, requiresAuth?: boolean }>}
   */
  const toggleWishlist = useCallback(
    async (product) => {
      if (!isAuthenticated) {
        return { inWishlist: false, requiresAuth: true };
      }

      if (isInWishlist(product.id)) {
        await removeFromWishlist(product.id);
        return { inWishlist: false, requiresAuth: false };
      } else {
        await addToWishlist(product);
        return { inWishlist: true, requiresAuth: false };
      }
    },
    [isAuthenticated, isInWishlist, addToWishlist, removeFromWishlist]
  );

  const value = useMemo(
    () => ({
      wishlist,
      wishlistIds,
      totalWishlistItems: wishlist.length,
      loading,
      error,
      isInWishlist,
      addToWishlist,
      removeFromWishlist,
      toggleWishlist,
      refreshWishlist: fetchWishlist
    }),
    [
      wishlist,
      wishlistIds,
      loading,
      error,
      isInWishlist,
      addToWishlist,
      removeFromWishlist,
      toggleWishlist,
      fetchWishlist
    ]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export default WishlistContext;
